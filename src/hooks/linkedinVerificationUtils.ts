import { apiFetchWithTimeout } from "../utils/apiError";
import {
  CandidateVerificationInfo,
  TrustWeights,
  VerificationAuditEntry,
  VerificationResult,
} from "../utils/linkedinTrustEngine";

export const VERIFICATION_STEPS: ReadonlyArray<{
  progress: number;
  text: string;
}> = [
  {
    progress: 35,
    text: "2/5: Cross-referencing public headline & seniority level against resume...",
  },
  {
    progress: 60,
    text: "3/5: Reconciling work history dates, companies, and education credentials...",
  },
  {
    progress: 85,
    text: "4/5: Applying custom trust factor weights & auditing endorsements...",
  },
];

export function detectDarkTheme(): boolean {
  if (typeof document === "undefined") return false;
  const t = document.documentElement.getAttribute("data-theme");
  return (
    t === "figma-dark" ||
    t === "quantum-5026" ||
    document.documentElement.classList.contains("dark")
  );
}

export function safeWriteLocalStorage(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage errors
  }
}

export function extractCandidateVerificationInfo(
  resumeData: any
): CandidateVerificationInfo {
  const candidateName = resumeData?.name || "Candidate";
  const targetRole =
    resumeData?.targetRole ||
    resumeData?.careerPath?.topRole ||
    "Target Role";
  const skills: string[] = Array.isArray(resumeData?.foundSkills)
    ? resumeData.foundSkills
    : [];
  const timeline: Array<{ role: string; company: string; duration?: string }> =
    Array.isArray(resumeData?.careerTimeline)
      ? resumeData.careerTimeline
      : [];
  return { candidateName, targetRole, skills, timeline };
}

export function buildVerificationAuditEntry(
  rawScore: number,
  verificationResult: Pick<
    VerificationResult,
    "endorsementsScore" | "workHistoryScore" | "educationScore" | "identityRoleScore"
  >
): VerificationAuditEntry {
  const scoreToRecord = Math.max(0, Math.min(100, Math.round(rawScore)));
  const timeLabel = new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
  return {
    id: `audit-${Date.now()}`,
    auditLabel: "Audit #4",
    timestamp: timeLabel,
    credibilityScore: scoreToRecord,
    endorsements: verificationResult.endorsementsScore,
    workHistory: verificationResult.workHistoryScore,
    education: verificationResult.educationScore,
    identityRole: verificationResult.identityRoleScore,
    note: "Verified snapshot",
  };
}

export interface LiveVerificationRequestParams {
  linkedinUrl: string;
  profileText: string;
  resumeText: string;
  resumeData: any;
  normalizedWeights: TrustWeights;
  fallbackScore: number | null;
  signal: AbortSignal;
}

export interface LiveVerificationPayload {
  finalUrl: string;
  finalProfile: string;
  resolvedScore: number | null;
}

export async function requestLinkedInTrustVerification({
  linkedinUrl,
  profileText,
  resumeText,
  resumeData,
  normalizedWeights,
  fallbackScore,
  signal,
}: LiveVerificationRequestParams): Promise<LiveVerificationPayload> {
  const response = await apiFetchWithTimeout("/api/linkedin/verify-trust", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal,
    timeoutMs: 15_000,
    body: JSON.stringify({
      linkedinUrl,
      linkedinData: profileText,
      resumeText,
      resumeData,
      weights: normalizedWeights,
    }),
  });
  const data = await response.json().catch(() => null);

  const finalUrl = data?.normalizedUrl || linkedinUrl;
  const finalProfile =
    profileText.trim() || data?.synchronizedProfileData || "";
  const resolvedScore =
    typeof data?.credibilityScore === "number" &&
    Number.isFinite(data.credibilityScore)
      ? data.credibilityScore
      : fallbackScore;

  return { finalUrl, finalProfile, resolvedScore };
}
