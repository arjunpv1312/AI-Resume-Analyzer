import type {
  CandidateVerificationInfo,
  NormalizedTrustWeights,
  TrustFactor,
  TrustWeights,
  VerificationAuditCheck,
  VerificationResult,
} from "./linkedinTrustTypesAndStorage";
import {
  resolveFactorStatus,
  scoreEducation,
  scoreEndorsements,
  scoreIdentityAndRole,
  scoreWorkHistory,
} from "./linkedinTrustScoring";

export {
  DEFAULT_WEIGHTS,
  WEIGHT_STORAGE_KEY,
  AUDIT_HISTORY_STORAGE_KEY,
  TRUST_WEIGHT_PRESETS,
  DEFAULT_PAST_AUDITS,
  loadSavedTrustWeights,
  loadSavedAuditHistory,
  normalizeTrustWeights,
  buildFiveAuditTrendData,
  computeTrendStats,
  getTrustTierLabel,
  formatVerificationReport,
} from "./linkedinTrustTypesAndStorage";

export type {
  TrustWeights,
  TrustFactor,
  VerificationAuditEntry,
  CandidateVerificationInfo,
  NormalizedTrustWeights,
  VerificationAuditCheck,
  VerificationResult,
  TrustTrendStats,
} from "./linkedinTrustTypesAndStorage";

function buildTrustFactors(params: {
  endorsementsScore: number;
  workHistoryScore: number;
  educationScore: number;
  identityRoleScore: number;
  weights: TrustWeights;
  normalizedWeights: NormalizedTrustWeights;
  urlProvided: boolean;
  targetRole: string;
}): TrustFactor[] {
  const {
    endorsementsScore,
    workHistoryScore,
    educationScore,
    identityRoleScore,
    weights,
    normalizedWeights,
    urlProvided,
    targetRole,
  } = params;

  const makeFactor = (
    key: keyof TrustWeights,
    name: string,
    shortLabel: string,
    score: number,
    description: string
  ): TrustFactor => ({
    key,
    name,
    shortLabel,
    score,
    rawWeight: weights[key],
    normalizedWeight: normalizedWeights[key],
    weightedContribution: Number(
      ((score * normalizedWeights[key]) / 100).toFixed(1)
    ),
    weight: `${normalizedWeights[key]}% Weight`,
    status: resolveFactorStatus(score),
    description,
  });

  return [
    makeFactor(
      "endorsements",
      "Endorsements & Skill Alignment",
      "Endorsements",
      endorsementsScore,
      "Cross-checks public LinkedIn skill endorsements and domain keywords against resume competencies."
    ),
    makeFactor(
      "workHistory",
      "Work History Consistency",
      "Work History Consistency",
      workHistoryScore,
      "Reconciles employment timeline dates, company names, and role progression between resume and LinkedIn."
    ),
    makeFactor(
      "education",
      "Education Verification",
      "Education Verification",
      educationScore,
      "Validates academic degrees, university credentials, and professional certifications across profiles."
    ),
    makeFactor(
      "identityRole",
      "Identity & Role Authenticity",
      "Identity & Role",
      identityRoleScore,
      urlProvided
        ? `Public vanity URL and headline verified against target role (${targetRole}).`
        : "Paste your LinkedIn profile URL to authenticate public handle and headline seniority."
    ),
  ];
}

function buildAuditChecks(params: {
  urlProvided: boolean;
  normUrl: string;
  workHistoryScore: number;
  endorsementsScore: number;
  educationScore: number;
  identityRoleScore: number;
  normalizedWeights: NormalizedTrustWeights;
  targetRole: string;
}): VerificationAuditCheck[] {
  const {
    urlProvided,
    normUrl,
    workHistoryScore,
    endorsementsScore,
    educationScore,
    identityRoleScore,
    normalizedWeights,
    targetRole,
  } = params;

  return [
    {
      title: "Public Vanity URL Structure",
      passed: urlProvided && normUrl.includes("linkedin.com/in/"),
      details: urlProvided
        ? "Valid canonical LinkedIn vanity address"
        : "Missing LinkedIn public profile URL",
    },
    {
      title: "Work History & Tenure Concordance",
      passed: workHistoryScore >= 75,
      details: `Work History Consistency scored ${workHistoryScore}% (${normalizedWeights.workHistory}% weight)`,
    },
    {
      title: "Endorsements & Skill Overlap",
      passed: endorsementsScore >= 75,
      details: `Endorsements & Skills scored ${endorsementsScore}% (${normalizedWeights.endorsements}% weight)`,
    },
    {
      title: "Education & Credential Verification",
      passed: educationScore >= 75,
      details: `Academic & certification check scored ${educationScore}% (${normalizedWeights.education}% weight)`,
    },
    {
      title: "Identity & Headline Seniority Match",
      passed: identityRoleScore >= 72,
      details: `Alignment verified for ${targetRole} (${normalizedWeights.identityRole}% weight)`,
    },
  ];
}

export function computeLinkedInVerification(params: {
  linkedinUrl: string;
  profileText: string;
  resumeText: string;
  resumeSummary?: string;
  candidateInfo: CandidateVerificationInfo;
  weights: TrustWeights;
  normalizedWeights: NormalizedTrustWeights;
}): VerificationResult {
  const {
    linkedinUrl,
    profileText,
    resumeText,
    resumeSummary,
    candidateInfo,
    weights,
    normalizedWeights,
  } = params;

  const urlProvided = !!linkedinUrl.trim();
  const textProvided = !!profileText.trim();
  if (!urlProvided && !textProvided) {
    return {
      isMissing: true,
      compositeTrustScore: null,
      equalBaselineScore: null,
      weightDelta: 0,
      endorsementsScore: 0,
      workHistoryScore: 0,
      educationScore: 0,
      identityRoleScore: 0,
      trustFactors: [],
      auditChecks: [
        {
          title: "LinkedIn Profile Status",
          passed: false,
          details: "LinkedIn is missing — enter your URL or paste profile summary below.",
        },
      ],
    };
  }

  const normUrl = linkedinUrl.toLowerCase();
  const normText = profileText.toLowerCase();
  const normResume = (resumeText || resumeSummary || "").toLowerCase();

  const identityRoleScore = scoreIdentityAndRole({
    urlProvided,
    textProvided,
    normUrl,
    normText,
    candidateInfo,
  });
  const workHistoryScore = scoreWorkHistory({
    urlProvided,
    textProvided,
    profileText,
    normText,
    candidateInfo,
  });
  const endorsementsScore = scoreEndorsements({
    urlProvided,
    textProvided,
    normText,
    candidateInfo,
  });
  const educationScore = scoreEducation({
    urlProvided,
    textProvided,
    profileText,
    normResume,
  });

  const equalBaselineScore = Math.round(
    endorsementsScore * 0.25 +
      workHistoryScore * 0.25 +
      educationScore * 0.25 +
      identityRoleScore * 0.25
  );
  const compositeTrustScore = Math.round(
    (endorsementsScore * normalizedWeights.endorsements +
      workHistoryScore * normalizedWeights.workHistory +
      educationScore * normalizedWeights.education +
      identityRoleScore * normalizedWeights.identityRole) /
      100
  );

  const trustFactors = buildTrustFactors({
    endorsementsScore,
    workHistoryScore,
    educationScore,
    identityRoleScore,
    weights,
    normalizedWeights,
    urlProvided,
    targetRole: candidateInfo.targetRole,
  });
  const auditChecks = buildAuditChecks({
    urlProvided,
    normUrl,
    workHistoryScore,
    endorsementsScore,
    educationScore,
    identityRoleScore,
    normalizedWeights,
    targetRole: candidateInfo.targetRole,
  });

  return {
    isMissing: false,
    compositeTrustScore,
    equalBaselineScore,
    weightDelta: compositeTrustScore - equalBaselineScore,
    endorsementsScore,
    workHistoryScore,
    educationScore,
    identityRoleScore,
    trustFactors,
    auditChecks,
  };
}
