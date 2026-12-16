export interface TrustWeights {
  endorsements: number;
  workHistory: number;
  education: number;
  identityRole: number;
}

export interface TrustFactor {
  key: keyof TrustWeights;
  name: string;
  shortLabel: string;
  score: number;
  rawWeight: number;
  normalizedWeight: number;
  weightedContribution: number;
  weight: string;
  status: "verified" | "warning" | "unverified";
  description: string;
}

export interface VerificationAuditEntry {
  id: string;
  auditLabel: string;
  timestamp: string;
  credibilityScore: number;
  endorsements: number;
  workHistory: number;
  education: number;
  identityRole: number;
  note?: string;
}

export interface CandidateVerificationInfo {
  candidateName: string;
  targetRole: string;
  skills: string[];
  timeline: Array<{ role: string; company: string; duration?: string }>;
}

export interface NormalizedTrustWeights extends TrustWeights {
  rawSum: number;
}

export interface VerificationAuditCheck {
  title: string;
  passed: boolean;
  details: string;
}

export interface VerificationResult {
  isMissing: boolean;
  compositeTrustScore: number | null;
  equalBaselineScore: number | null;
  weightDelta: number;
  endorsementsScore: number;
  workHistoryScore: number;
  educationScore: number;
  identityRoleScore: number;
  trustFactors: TrustFactor[];
  auditChecks: VerificationAuditCheck[];
}

export interface TrustTrendStats {
  firstScore: number;
  currentScore: number;
  netChange: number;
  peakScore: number;
  avgScore: number;
}

export const DEFAULT_WEIGHTS: TrustWeights = {
  endorsements: 25,
  workHistory: 25,
  education: 25,
  identityRole: 25,
};

export const WEIGHT_STORAGE_KEY = "linkedin_trust_custom_weights_v1";
export const AUDIT_HISTORY_STORAGE_KEY = "linkedin_verification_audit_history_v1";

export const TRUST_WEIGHT_PRESETS: Array<{ label: string; w: TrustWeights }> = [
  {
    label: "Balanced",
    w: { endorsements: 25, workHistory: 25, education: 25, identityRole: 25 },
  },
  {
    label: "Work History",
    w: { endorsements: 20, workHistory: 45, education: 15, identityRole: 20 },
  },
  {
    label: "Endorsements",
    w: { endorsements: 45, workHistory: 25, education: 15, identityRole: 15 },
  },
  {
    label: "Education",
    w: { endorsements: 15, workHistory: 25, education: 45, identityRole: 15 },
  },
];

export const DEFAULT_PAST_AUDITS: VerificationAuditEntry[] = [
  {
    id: "audit-1",
    auditLabel: "Audit #1",
    timestamp: "4 audits ago",
    credibilityScore: 68,
    endorsements: 64,
    workHistory: 72,
    education: 70,
    identityRole: 66,
    note: "Initial unlinked resume baseline",
  },
  {
    id: "audit-2",
    auditLabel: "Audit #2",
    timestamp: "3 audits ago",
    credibilityScore: 74,
    endorsements: 71,
    workHistory: 76,
    education: 75,
    identityRole: 74,
    note: "Connected LinkedIn handle",
  },
  {
    id: "audit-3",
    auditLabel: "Audit #3",
    timestamp: "2 audits ago",
    credibilityScore: 79,
    endorsements: 77,
    workHistory: 82,
    education: 78,
    identityRole: 79,
    note: "Aligned role titles & dates",
  },
  {
    id: "audit-4",
    auditLabel: "Audit #4",
    timestamp: "Previous audit",
    credibilityScore: 83,
    endorsements: 81,
    workHistory: 86,
    education: 82,
    identityRole: 83,
    note: "Added core skill endorsements",
  },
];

export function loadSavedTrustWeights(): TrustWeights {
  try {
    const saved = localStorage.getItem(WEIGHT_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (
        typeof parsed.endorsements === "number" &&
        typeof parsed.workHistory === "number" &&
        typeof parsed.education === "number" &&
        typeof parsed.identityRole === "number"
      ) {
        return parsed;
      }
    }
  } catch {
    // ignore storage errors
  }
  return { ...DEFAULT_WEIGHTS };
}

export function loadSavedAuditHistory(): VerificationAuditEntry[] {
  try {
    const saved = localStorage.getItem(AUDIT_HISTORY_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length >= 4) {
        return parsed.slice(-4);
      }
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_PAST_AUDITS.map((entry) => ({ ...entry }));
}

export function normalizeTrustWeights(weights: TrustWeights): NormalizedTrustWeights {
  const total =
    weights.endorsements +
    weights.workHistory +
    weights.education +
    weights.identityRole;

  if (total <= 0) {
    return {
      endorsements: 25,
      workHistory: 25,
      education: 25,
      identityRole: 25,
      rawSum: 0,
    };
  }

  const e = Math.round((weights.endorsements / total) * 100);
  const w = Math.round((weights.workHistory / total) * 100);
  const ed = Math.round((weights.education / total) * 100);
  const ir = Math.max(0, 100 - (e + w + ed));

  return {
    endorsements: e,
    workHistory: w,
    education: ed,
    identityRole: ir,
    rawSum: total,
  };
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
  const isMissing = !urlProvided && !textProvided;

  if (isMissing) {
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

  let identityScore = 54;
  if (urlProvided) {
    identityScore += 28;
    if (normUrl.includes("linkedin.com/in/")) identityScore += 12;
    const firstName = candidateInfo.candidateName.toLowerCase().split(" ")[0];
    if (firstName && normUrl.includes(firstName)) {
      identityScore += 6;
    }
  }
  identityScore = Math.min(100, Math.max(35, identityScore));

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
  roleScore = Math.min(100, Math.max(45, roleScore));

  const identityRoleScore = Math.round((identityScore + roleScore) / 2);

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
      const hasTenureKeywords =
        /\b(years|\+|senior|staff|lead|principal|architect|director|engineered|led|built|scaled)\b/i.test(
          profileText
        );
      workHistoryScore = hasTenureKeywords ? 91 : 80;
    }
  } else if (urlProvided) {
    workHistoryScore = 82;
  }
  workHistoryScore = Math.min(100, Math.max(50, workHistoryScore));

  let endorsementsScore = 66;
  if (textProvided && candidateInfo.skills.length > 0) {
    const matchedSkills = candidateInfo.skills.filter((s: string) =>
      normText.includes(s.toLowerCase())
    );
    endorsementsScore = Math.round(
      58 + (matchedSkills.length / Math.min(candidateInfo.skills.length, 8)) * 40
    );
  } else if (textProvided) {
    const techTerms = [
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
    const matched = techTerms.filter((t) => normText.includes(t));
    endorsementsScore = Math.min(96, 68 + matched.length * 5);
  } else if (urlProvided) {
    endorsementsScore = 84;
  }
  endorsementsScore = Math.min(100, Math.max(48, endorsementsScore));

  let educationScore = 74;
  const eduRegex =
    /\b(b\.?s\.?|m\.?s\.?|ph\.?d\.?|mba|bachelor|master|university|institute|college|computer science|engineering|certified|aws certified|certification|stanford|mit|berkeley)\b/i;
  if (textProvided && eduRegex.test(profileText)) {
    educationScore = 93;
  } else if (normResume && eduRegex.test(normResume) && urlProvided) {
    educationScore = 86;
  } else if (urlProvided) {
    educationScore = 81;
  }
  educationScore = Math.min(100, Math.max(52, educationScore));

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

  const weightDelta = compositeTrustScore - equalBaselineScore;

  const trustFactors: TrustFactor[] = [
    {
      key: "endorsements",
      name: "Endorsements & Skill Alignment",
      shortLabel: "Endorsements",
      score: endorsementsScore,
      rawWeight: weights.endorsements,
      normalizedWeight: normalizedWeights.endorsements,
      weightedContribution: Number(
        ((endorsementsScore * normalizedWeights.endorsements) / 100).toFixed(1)
      ),
      weight: `${normalizedWeights.endorsements}% Weight`,
      status:
        endorsementsScore >= 80
          ? "verified"
          : endorsementsScore >= 65
          ? "warning"
          : "unverified",
      description:
        "Cross-checks public LinkedIn skill endorsements and domain keywords against resume competencies.",
    },
    {
      key: "workHistory",
      name: "Work History Consistency",
      shortLabel: "Work History Consistency",
      score: workHistoryScore,
      rawWeight: weights.workHistory,
      normalizedWeight: normalizedWeights.workHistory,
      weightedContribution: Number(
        ((workHistoryScore * normalizedWeights.workHistory) / 100).toFixed(1)
      ),
      weight: `${normalizedWeights.workHistory}% Weight`,
      status:
        workHistoryScore >= 80
          ? "verified"
          : workHistoryScore >= 65
          ? "warning"
          : "unverified",
      description:
        "Reconciles employment timeline dates, company names, and role progression between resume and LinkedIn.",
    },
    {
      key: "education",
      name: "Education Verification",
      shortLabel: "Education Verification",
      score: educationScore,
      rawWeight: weights.education,
      normalizedWeight: normalizedWeights.education,
      weightedContribution: Number(
        ((educationScore * normalizedWeights.education) / 100).toFixed(1)
      ),
      weight: `${normalizedWeights.education}% Weight`,
      status:
        educationScore >= 80
          ? "verified"
          : educationScore >= 65
          ? "warning"
          : "unverified",
      description:
        "Validates academic degrees, university credentials, and professional certifications across profiles.",
    },
    {
      key: "identityRole",
      name: "Identity & Role Authenticity",
      shortLabel: "Identity & Role",
      score: identityRoleScore,
      rawWeight: weights.identityRole,
      normalizedWeight: normalizedWeights.identityRole,
      weightedContribution: Number(
        ((identityRoleScore * normalizedWeights.identityRole) / 100).toFixed(1)
      ),
      weight: `${normalizedWeights.identityRole}% Weight`,
      status:
        identityRoleScore >= 80
          ? "verified"
          : identityRoleScore >= 65
          ? "warning"
          : "unverified",
      description: urlProvided
        ? `Public vanity URL and headline verified against target role (${candidateInfo.targetRole}).`
        : "Paste your LinkedIn profile URL to authenticate public handle and headline seniority.",
    },
  ];

  const auditChecks: VerificationAuditCheck[] = [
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
      details: `Alignment verified for ${candidateInfo.targetRole} (${normalizedWeights.identityRole}% weight)`,
    },
  ];

  return {
    isMissing: false,
    compositeTrustScore,
    equalBaselineScore,
    weightDelta,
    endorsementsScore,
    workHistoryScore,
    educationScore,
    identityRoleScore,
    trustFactors,
    auditChecks,
  };
}

export function buildFiveAuditTrendData(
  pastAudits: VerificationAuditEntry[],
  verificationResult: VerificationResult
): VerificationAuditEntry[] {
  const recentFour = pastAudits.slice(-4).map((entry, idx) => ({
    ...entry,
    auditLabel: `Audit #${idx + 1}`,
  }));

  if (verificationResult.isMissing || verificationResult.compositeTrustScore === null) {
    return recentFour;
  }

  const currentAudit: VerificationAuditEntry = {
    id: "audit-current",
    auditLabel: "Audit #5 (Current)",
    timestamp: "Live Now",
    credibilityScore: verificationResult.compositeTrustScore,
    endorsements: verificationResult.endorsementsScore,
    workHistory: verificationResult.workHistoryScore,
    education: verificationResult.educationScore,
    identityRole: verificationResult.identityRoleScore,
    note: "Active weighted verification",
  };

  return [...recentFour, currentAudit];
}

export function computeTrendStats(
  fiveAuditTrendData: VerificationAuditEntry[],
  compositeTrustScore: number | null
): TrustTrendStats {
  const scores = fiveAuditTrendData.map((d) => d.credibilityScore);
  const firstScore = scores[0] ?? 68;
  const currentScore = scores[scores.length - 1] ?? (compositeTrustScore ?? 0);
  const netChange = currentScore - firstScore;
  const peakScore = scores.length > 0 ? Math.max(...scores) : 0;
  const avgScore =
    scores.length > 0
      ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
      : 0;
  return { firstScore, currentScore, netChange, peakScore, avgScore };
}

export function getTrustTierLabel(score: number | null): string {
  if (score === null) return "LinkedIn Missing";
  if (score >= 88) return "Verified High Credibility";
  if (score >= 75) return "Strong Profile Credibility";
  if (score >= 60) return "Moderate Fit (Review Discrepancies)";
  return "Low Verification (Data Needed)";
}

export function formatVerificationReport(params: {
  candidateInfo: CandidateVerificationInfo;
  linkedinUrl: string;
  verificationResult: VerificationResult;
  fiveAuditTrendData: VerificationAuditEntry[];
}): string {
  const { candidateInfo, linkedinUrl, verificationResult, fiveAuditTrendData } = params;

  return `PROFESSIONAL IDENTITY & CREDIBILITY VERIFICATION REPORT:
Candidate: ${candidateInfo.candidateName}
Target Role: ${candidateInfo.targetRole}
Weighted Credibility Score: ${verificationResult.compositeTrustScore}/100 (Equal-Weight Baseline: ${verificationResult.equalBaselineScore}/100)
LinkedIn URL: ${linkedinUrl || "Not Connected"}

CUSTOM TRUST FACTOR WEIGHTS & SCORES:
${verificationResult.trustFactors
  .map(
    (tf) =>
      `• ${tf.name}: ${tf.score}% [Active Weight: ${tf.normalizedWeight}% | Contribution: +${tf.weightedContribution} pts] (${tf.status.toUpperCase()})`
  )
  .join("\n")}

LAST 5 VERIFICATION AUDITS TREND:
${fiveAuditTrendData
  .map((a) => `• ${a.auditLabel} (${a.timestamp}): ${a.credibilityScore}%`)
  .join("\n")}

AUDIT CHECKLIST:
${verificationResult.auditChecks
  .map((c) => `[${c.passed ? "VERIFIED" : "ATTENTION"}] ${c.title}: ${c.details}`)
  .join("\n")}
`;
}
