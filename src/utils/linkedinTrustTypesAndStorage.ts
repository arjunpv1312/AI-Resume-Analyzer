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

function isFiniteNonNegative(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function sanitizeStoredAuditEntry(raw: unknown): VerificationAuditEntry | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const item = raw as Record<string, unknown>;
  if (
    typeof item.id !== "string" ||
    typeof item.auditLabel !== "string" ||
    typeof item.timestamp !== "string" ||
    !isFiniteNonNegative(item.credibilityScore) ||
    !isFiniteNonNegative(item.endorsements) ||
    !isFiniteNonNegative(item.workHistory) ||
    !isFiniteNonNegative(item.education) ||
    !isFiniteNonNegative(item.identityRole)
  ) {
    return null;
  }
  return {
    id: item.id,
    auditLabel: item.auditLabel,
    timestamp: item.timestamp,
    credibilityScore: Math.min(100, item.credibilityScore),
    endorsements: Math.min(100, item.endorsements),
    workHistory: Math.min(100, item.workHistory),
    education: Math.min(100, item.education),
    identityRole: Math.min(100, item.identityRole),
    ...(typeof item.note === "string" ? { note: item.note } : {}),
  };
}

export function loadSavedTrustWeights(): TrustWeights {
  try {
    const saved = localStorage.getItem(WEIGHT_STORAGE_KEY);
    if (saved) {
      const parsed: unknown = JSON.parse(saved);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        const candidate = parsed as Record<string, unknown>;
        if (
          isFiniteNonNegative(candidate.endorsements) &&
          isFiniteNonNegative(candidate.workHistory) &&
          isFiniteNonNegative(candidate.education) &&
          isFiniteNonNegative(candidate.identityRole)
        ) {
          return {
            endorsements: candidate.endorsements,
            workHistory: candidate.workHistory,
            education: candidate.education,
            identityRole: candidate.identityRole,
          };
        }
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
      const parsed: unknown = JSON.parse(saved);
      if (Array.isArray(parsed)) {
        const valid = parsed
          .map(sanitizeStoredAuditEntry)
          .filter((entry): entry is VerificationAuditEntry => entry !== null);
        if (valid.length >= 4) {
          return valid.slice(-4);
        }
      }
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_PAST_AUDITS.map((entry) => ({ ...entry }));
}

export function normalizeTrustWeights(weights: TrustWeights): NormalizedTrustWeights {
  const safeE = isFiniteNonNegative(weights.endorsements) ? weights.endorsements : 0;
  const safeW = isFiniteNonNegative(weights.workHistory) ? weights.workHistory : 0;
  const safeEd = isFiniteNonNegative(weights.education) ? weights.education : 0;
  const safeIr = isFiniteNonNegative(weights.identityRole) ? weights.identityRole : 0;
  const total = safeE + safeW + safeEd + safeIr;

  if (total <= 0) {
    return {
      endorsements: 25,
      workHistory: 25,
      education: 25,
      identityRole: 25,
      rawSum: 0,
    };
  }

  const e = Math.round((safeE / total) * 100);
  const w = Math.round((safeW / total) * 100);
  const ed = Math.round((safeEd / total) * 100);
  const ir = Math.max(0, 100 - (e + w + ed));

  return {
    endorsements: e,
    workHistory: w,
    education: ed,
    identityRole: ir,
    rawSum: total,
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
  const scores = fiveAuditTrendData
    .map((d) => d.credibilityScore)
    .filter((s) => Number.isFinite(s));
  const fallbackCurrent =
    compositeTrustScore !== null && Number.isFinite(compositeTrustScore)
      ? compositeTrustScore
      : 0;
  const firstScore = scores[0] ?? 68;
  const currentScore = scores[scores.length - 1] ?? fallbackCurrent;
  const netChange = currentScore - firstScore;
  const peakScore = scores.length > 0 ? Math.max(...scores) : 0;
  const avgScore =
    scores.length > 0
      ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
      : 0;
  return { firstScore, currentScore, netChange, peakScore, avgScore };
}

export function getTrustTierLabel(score: number | null): string {
  if (score === null || !Number.isFinite(score)) return "LinkedIn Missing";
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
