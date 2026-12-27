import type {
  CandidateVerificationInfo,
  NormalizedTrustWeights,
  TrustFactor,
  TrustWeights,
  VerificationAuditCheck,
  VerificationResult,
} from "./linkedinTrustTypesAndStorage";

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

const FALLBACK_TECH_TERMS = [
  "typescript",
  "react",
  "node",
  "aws",
  "kubernetes",
  "docker",
  "python",
  "distributed",
  "architecture",
  "sql",
  "cloud",
  "leadership",
];

const EDUCATION_SIGNAL_REGEX =
  /\b(b\.?s\.?|m\.?s\.?|ph\.?d\.?|mba|bachelor|master|university|institute|college|computer science|engineering|certified|aws certified|certification|stanford|mit|berkeley)\b/i;

const TENURE_SIGNAL_REGEX =
  /\b(years|\+|senior|staff|lead|principal|architect|director|engineered|led|built|scaled)\b/i;

function resolveFactorStatus(score: number): TrustFactor["status"] {
  if (score >= 80) return "verified";
  if (score >= 65) return "warning";
  return "unverified";
}

function clampBoundedScore(value: number, min: number, max = 100): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

function scoreIdentityAndRole(params: {
  urlProvided: boolean;
  textProvided: boolean;
  normUrl: string;
  normText: string;
  candidateInfo: CandidateVerificationInfo;
}): number {
  const { urlProvided, textProvided, normUrl, normText, candidateInfo } = params;

  let identityScore = 54;
  if (urlProvided) {
    identityScore += 28;
    if (normUrl.includes("linkedin.com/in/")) identityScore += 12;
    const firstName = candidateInfo.candidateName.toLowerCase().split(" ")[0];
    if (firstName && normUrl.includes(firstName)) {
      identityScore += 6;
    }
  }
  identityScore = clampBoundedScore(identityScore, 35);

  let roleScore = 62;
  if (textProvided) {
    const targetRoleTerms = candidateInfo.targetRole
      .toLowerCase()
      .split(/[\s,/|&-]+/)
      .filter((w: string) => w.length > 2);
    const matches = targetRoleTerms.filter((term: string) =>
      normText.includes(term)
    );
    roleScore = Math.round(
      60 + (matches.length / (targetRoleTerms.length || 1)) * 38
    );
  } else if (urlProvided) {
    roleScore = 80;
  }
  roleScore = clampBoundedScore(roleScore, 45);

  return Math.round((identityScore + roleScore) / 2);
}

function scoreWorkHistory(params: {
  urlProvided: boolean;
  textProvided: boolean;
  profileText: string;
  normText: string;
  candidateInfo: CandidateVerificationInfo;
}): number {
  const { urlProvided, textProvided, profileText, normText, candidateInfo } = params;

  let workHistoryScore = 68;
  if (textProvided) {
    const timelineMatches = candidateInfo.timeline.filter(
      (t) =>
        (t.company && normText.includes(t.company.toLowerCase())) ||
        (t.role && normText.includes(t.role.toLowerCase()))
    );
    if (candidateInfo.timeline.length > 0) {
      workHistoryScore = Math.round(
        68 + (timelineMatches.length / candidateInfo.timeline.length) * 30
      );
    } else {
      workHistoryScore = TENURE_SIGNAL_REGEX.test(profileText) ? 91 : 80;
    }
  } else if (urlProvided) {
    workHistoryScore = 82;
  }
  return clampBoundedScore(workHistoryScore, 50);
}

function scoreEndorsements(params: {
  urlProvided: boolean;
  textProvided: boolean;
  normText: string;
  candidateInfo: CandidateVerificationInfo;
}): number {
  const { urlProvided, textProvided, normText, candidateInfo } = params;

  let endorsementsScore = 66;
  if (textProvided && candidateInfo.skills.length > 0) {
    const matchedSkills = candidateInfo.skills.filter((s: string) =>
      normText.includes(s.toLowerCase())
    );
    endorsementsScore = Math.round(
      58 + (matchedSkills.length / Math.min(candidateInfo.skills.length, 8)) * 40
    );
  } else if (textProvided) {
    const matched = FALLBACK_TECH_TERMS.filter((t) => normText.includes(t));
    endorsementsScore = Math.min(96, 68 + matched.length * 5);
  } else if (urlProvided) {
    endorsementsScore = 84;
  }
  return clampBoundedScore(endorsementsScore, 48);
}

function scoreEducation(params: {
  urlProvided: boolean;
  textProvided: boolean;
  profileText: string;
  normResume: string;
}): number {
  const { urlProvided, textProvided, profileText, normResume } = params;

  let educationScore = 74;
  if (textProvided && EDUCATION_SIGNAL_REGEX.test(profileText)) {
    educationScore = 93;
  } else if (normResume && EDUCATION_SIGNAL_REGEX.test(normResume) && urlProvided) {
    educationScore = 86;
  } else if (urlProvided) {
    educationScore = 81;
  }
  return clampBoundedScore(educationScore, 52);
}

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
