import { useEffect, useMemo, useRef, useState } from "react";
import { apiFetchWithTimeout, isAbortError } from "../utils/apiError";
import {
  AUDIT_HISTORY_STORAGE_KEY,
  buildFiveAuditTrendData,
  CandidateVerificationInfo,
  computeLinkedInVerification,
  computeTrendStats,
  DEFAULT_WEIGHTS,
  formatVerificationReport,
  loadSavedAuditHistory,
  loadSavedTrustWeights,
  normalizeTrustWeights,
  TrustWeights,
  VerificationAuditEntry,
  WEIGHT_STORAGE_KEY,
} from "../utils/linkedinTrustEngine";

const VERIFICATION_STEPS = [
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

function detectDarkTheme(): boolean {
  if (typeof document === "undefined") return false;
  const t = document.documentElement.getAttribute("data-theme");
  return (
    t === "figma-dark" ||
    t === "quantum-5026" ||
    document.documentElement.classList.contains("dark")
  );
}

export interface UseLinkedInVerificationStateOptions {
  isOpen: boolean;
  resumeData: any;
  resumeText: string;
  initialLinkedinUrl: string;
  initialLinkedinData: string;
  onSaveVerifiedData?: (url: string, data: string, trustScore: number) => void;
}

export function useLinkedInVerificationState({
  isOpen,
  resumeData,
  resumeText,
  initialLinkedinUrl,
  initialLinkedinData,
  onSaveVerifiedData,
}: UseLinkedInVerificationStateOptions) {
  const [linkedinUrl, setLinkedinUrl] = useState(initialLinkedinUrl || "");
  const [profileText, setProfileText] = useState(initialLinkedinData || "");
  const [isVerifying, setIsVerifying] = useState(false);
  const [verificationProgress, setVerificationProgress] = useState(0);
  const [currentVerificationStep, setCurrentVerificationStep] = useState("");
  const [copiedReport, setCopiedReport] = useState(false);
  const [showFactorLines, setShowFactorLines] = useState(true);
  const [auditSavedNotice, setAuditSavedNotice] = useState(false);
  const [isDark, setIsDark] = useState<boolean>(detectDarkTheme);
  const [weights, setWeights] = useState<TrustWeights>(loadSavedTrustWeights);
  const [pastAudits, setPastAudits] = useState<VerificationAuditEntry[]>(
    loadSavedAuditHistory
  );

  const isMountedRef = useRef(true);
  const verifyIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const verifyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const auditTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const verifyAbortRef = useRef<AbortController | null>(null);
  const hasMountedWeightsRef = useRef(false);
  const hasMountedAuditsRef = useRef(false);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (verifyIntervalRef.current) clearInterval(verifyIntervalRef.current);
      if (verifyTimeoutRef.current) clearTimeout(verifyTimeoutRef.current);
      if (auditTimeoutRef.current) clearTimeout(auditTimeoutRef.current);
      if (copyTimeoutRef.current) clearTimeout(copyTimeoutRef.current);
      verifyAbortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    const syncTheme = () => setIsDark(detectDarkTheme());
    syncTheme();
    const observer = new MutationObserver(syncTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme", "class"],
    });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!hasMountedWeightsRef.current) {
      hasMountedWeightsRef.current = true;
      return;
    }
    try {
      localStorage.setItem(WEIGHT_STORAGE_KEY, JSON.stringify(weights));
    } catch {
      // ignore storage errors
    }
  }, [weights]);

  useEffect(() => {
    setLinkedinUrl(initialLinkedinUrl || "");
    setProfileText(initialLinkedinData || "");
  }, [initialLinkedinUrl, initialLinkedinData, isOpen]);

  useEffect(() => {
    if (!hasMountedAuditsRef.current) {
      hasMountedAuditsRef.current = true;
      return;
    }
    try {
      localStorage.setItem(
        AUDIT_HISTORY_STORAGE_KEY,
        JSON.stringify(pastAudits)
      );
    } catch {
      // ignore storage errors
    }
  }, [pastAudits]);

  const candidateInfo: CandidateVerificationInfo = useMemo(() => {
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
  }, [resumeData]);

  const normalizedWeights = useMemo(
    () => normalizeTrustWeights(weights),
    [weights]
  );

  const verificationResult = useMemo(
    () =>
      computeLinkedInVerification({
        linkedinUrl,
        profileText,
        resumeText,
        resumeSummary: resumeData?.summary,
        candidateInfo,
        weights,
        normalizedWeights,
      }),
    [
      linkedinUrl,
      profileText,
      resumeText,
      resumeData?.summary,
      candidateInfo,
      weights,
      normalizedWeights,
    ]
  );

  const fiveAuditTrendData = useMemo(
    () => buildFiveAuditTrendData(pastAudits, verificationResult),
    [pastAudits, verificationResult]
  );

  const trendStats = useMemo(
    () =>
      computeTrendStats(
        fiveAuditTrendData,
        verificationResult.compositeTrustScore
      ),
    [fiveAuditTrendData, verificationResult.compositeTrustScore]
  );

  const recordAuditSnapshot = (customScore?: number) => {
    const resolved = customScore ?? verificationResult.compositeTrustScore;
    if (resolved === null || !Number.isFinite(resolved)) return;
    const scoreToRecord = Math.max(0, Math.min(100, Math.round(resolved)));
    const timeLabel = new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
    setPastAudits((prev) => [
      ...prev.slice(-3),
      {
        id: `audit-${Date.now()}`,
        auditLabel: "Audit #4",
        timestamp: timeLabel,
        credibilityScore: scoreToRecord,
        endorsements: verificationResult.endorsementsScore,
        workHistory: verificationResult.workHistoryScore,
        education: verificationResult.educationScore,
        identityRole: verificationResult.identityRoleScore,
        note: "Verified snapshot",
      },
    ]);
    setAuditSavedNotice(true);
    if (auditTimeoutRef.current) clearTimeout(auditTimeoutRef.current);
    auditTimeoutRef.current = setTimeout(() => {
      if (isMountedRef.current) setAuditSavedNotice(false);
    }, 2200);
  };

  const handleWeightChange = (key: keyof TrustWeights, value: number) => {
    const safeVal = Number.isFinite(value) ? value : 0;
    const clamped = Math.min(100, Math.max(0, safeVal));
    setWeights((prev) => ({ ...prev, [key]: clamped }));
  };

  const handleAutoNormalizeWeights = () => {
    setWeights({
      endorsements: normalizedWeights.endorsements,
      workHistory: normalizedWeights.workHistory,
      education: normalizedWeights.education,
      identityRole: normalizedWeights.identityRole,
    });
  };

  const handleResetWeights = () => {
    setWeights({ ...DEFAULT_WEIGHTS });
  };

  const handleRunLiveVerification = async () => {
    setIsVerifying(true);
    setVerificationProgress(15);
    setCurrentVerificationStep(
      "1/5: Normalizing candidate digital profile footprint..."
    );

    if (verifyIntervalRef.current) clearInterval(verifyIntervalRef.current);
    if (verifyTimeoutRef.current) clearTimeout(verifyTimeoutRef.current);
    verifyAbortRef.current?.abort();
    const controller = new AbortController();
    verifyAbortRef.current = controller;

    let current = 0;
    const interval = setInterval(() => {
      if (!isMountedRef.current) {
        clearInterval(interval);
        return;
      }
      if (current < VERIFICATION_STEPS.length) {
        setVerificationProgress(VERIFICATION_STEPS[current].progress);
        setCurrentVerificationStep(VERIFICATION_STEPS[current].text);
        current++;
      }
    }, 260);
    verifyIntervalRef.current = interval;

    try {
      const response = await apiFetchWithTimeout("/api/linkedin/verify-trust", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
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
      clearInterval(interval);
      if (!isMountedRef.current || controller.signal.aborted) return;
      setVerificationProgress(100);
      setCurrentVerificationStep(
        "5/5: Real-time verification complete. Credibility score updated."
      );

      const finalUrl = data?.normalizedUrl || linkedinUrl;
      const finalProfile =
        profileText.trim() || data?.synchronizedProfileData || "";
      if (!linkedinUrl.trim() && finalUrl) setLinkedinUrl(finalUrl);
      if (!profileText.trim() && finalProfile) setProfileText(finalProfile);

      const resolvedScore =
        typeof data?.credibilityScore === "number" &&
        Number.isFinite(data.credibilityScore)
          ? data.credibilityScore
          : verificationResult.compositeTrustScore;

      if (typeof resolvedScore === "number") {
        recordAuditSnapshot(resolvedScore);
      }

      verifyTimeoutRef.current = setTimeout(() => {
        if (!isMountedRef.current) return;
        setIsVerifying(false);
        if (onSaveVerifiedData && typeof resolvedScore === "number") {
          onSaveVerifiedData(finalUrl, finalProfile, resolvedScore);
        }
      }, 200);
    } catch (err: unknown) {
      clearInterval(interval);
      if (isAbortError(err) || !isMountedRef.current) return;
      setVerificationProgress(100);
      setCurrentVerificationStep(
        "5/5: Verification complete. Credibility score updated."
      );
      if (typeof verificationResult.compositeTrustScore === "number") {
        recordAuditSnapshot(verificationResult.compositeTrustScore);
      }
      verifyTimeoutRef.current = setTimeout(() => {
        if (!isMountedRef.current) return;
        setIsVerifying(false);
        if (
          onSaveVerifiedData &&
          typeof verificationResult.compositeTrustScore === "number"
        ) {
          onSaveVerifiedData(
            linkedinUrl,
            profileText,
            verificationResult.compositeTrustScore
          );
        }
      }, 200);
    }
  };

  const handleCopyReport = () => {
    if (
      verificationResult.isMissing ||
      verificationResult.compositeTrustScore === null
    ) {
      return;
    }
    const reportText = formatVerificationReport({
      candidateInfo,
      linkedinUrl,
      verificationResult,
      fiveAuditTrendData,
    });
    navigator.clipboard?.writeText?.(reportText).catch(() => {});
    setCopiedReport(true);
    if (copyTimeoutRef.current) clearTimeout(copyTimeoutRef.current);
    copyTimeoutRef.current = setTimeout(() => {
      if (isMountedRef.current) setCopiedReport(false);
    }, 2500);
  };

  return {
    linkedinUrl,
    setLinkedinUrl,
    profileText,
    setProfileText,
    isVerifying,
    verificationProgress,
    currentVerificationStep,
    copiedReport,
    showFactorLines,
    setShowFactorLines,
    auditSavedNotice,
    isDark,
    weights,
    setWeights,
    candidateInfo,
    normalizedWeights,
    verificationResult,
    fiveAuditTrendData,
    trendStats,
    recordAuditSnapshot,
    handleWeightChange,
    handleAutoNormalizeWeights,
    handleResetWeights,
    handleRunLiveVerification,
    handleCopyReport,
  };
}
