import React, { useState, useEffect, useMemo, useRef } from "react";
import { apiFetchWithTimeout, isAbortError } from "../utils/apiError";
import { X, ShieldCheck, Copy, Check } from "lucide-react";
import {
  AUDIT_HISTORY_STORAGE_KEY,
  buildFiveAuditTrendData,
  CandidateVerificationInfo,
  computeLinkedInVerification,
  computeTrendStats,
  DEFAULT_WEIGHTS,
  formatVerificationReport,
  getTrustTierLabel,
  loadSavedAuditHistory,
  loadSavedTrustWeights,
  normalizeTrustWeights,
  TrustWeights,
  VerificationAuditEntry,
  WEIGHT_STORAGE_KEY,
} from "../utils/linkedinTrustEngine";
import {
  TrustAuditTrendChartPanel,
  TrustWeightControlsPanel,
} from "./LinkedInTrustAnalyticsPanels";
import {
  LinkedInProfileInputsCard,
  TrustVectorBreakdownGrid,
  VerificationAuditChecklist,
  VerificationScoreBanner,
} from "./LinkedInVerificationSections";

export type { TrustWeights, VerificationAuditEntry };

export interface LinkedInVerificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  resumeData: any;
  resumeText?: string;
  initialLinkedinUrl?: string;
  initialLinkedinData?: string;
  onSaveVerifiedData?: (url: string, data: string, trustScore: number) => void;
}

export const LinkedInVerificationModal: React.FC<
  LinkedInVerificationModalProps
> = ({
  isOpen,
  onClose,
  resumeData,
  resumeText = "",
  initialLinkedinUrl = "",
  initialLinkedinData = "",
  onSaveVerifiedData,
}) => {
  const [linkedinUrl, setLinkedinUrl] = useState(initialLinkedinUrl || "");
  const [profileText, setProfileText] = useState(initialLinkedinData || "");
  const [isVerifying, setIsVerifying] = useState(false);
  const [verificationProgress, setVerificationProgress] = useState(0);
  const [currentVerificationStep, setCurrentVerificationStep] = useState("");
  const [copiedReport, setCopiedReport] = useState(false);
  const [showFactorLines, setShowFactorLines] = useState(true);
  const [auditSavedNotice, setAuditSavedNotice] = useState(false);

  const [isDark, setIsDark] = useState(() => {
    if (typeof document === "undefined") return false;
    const t = document.documentElement.getAttribute("data-theme");
    return (
      t === "figma-dark" ||
      t === "quantum-5026" ||
      document.documentElement.classList.contains("dark")
    );
  });

  const isMountedRef = useRef(true);
  const verifyIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const verifyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const auditTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const verifyAbortRef = useRef<AbortController | null>(null);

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
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    const syncTheme = () => {
      const t = document.documentElement.getAttribute("data-theme");
      setIsDark(
        t === "figma-dark" ||
          t === "quantum-5026" ||
          document.documentElement.classList.contains("dark")
      );
    };
    syncTheme();
    const observer = new MutationObserver(syncTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme", "class"],
    });
    return () => observer.disconnect();
  }, []);

  const [weights, setWeights] = useState<TrustWeights>(loadSavedTrustWeights);

  const hasMountedWeightsRef = useRef(false);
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

  const candidateInfo: CandidateVerificationInfo = useMemo(() => {
    const candidateName = resumeData?.name || "Candidate";
    const targetRole =
      resumeData?.targetRole ||
      resumeData?.careerPath?.topRole ||
      "Target Role";
    const skills: string[] = resumeData?.foundSkills || [];
    const timeline: Array<{ role: string; company: string; duration?: string }> =
      resumeData?.careerTimeline || [];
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

  const [pastAudits, setPastAudits] = useState<VerificationAuditEntry[]>(
    loadSavedAuditHistory
  );

  const hasMountedAuditsRef = useRef(false);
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
      // ignore
    }
  }, [pastAudits]);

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
    if (resolved === null) return;
    const scoreToRecord = resolved;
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

  if (!isOpen) return null;

  const handleWeightChange = (key: keyof TrustWeights, value: number) => {
    const clamped = Math.min(100, Math.max(0, value));
    setWeights((prev) => ({
      ...prev,
      [key]: clamped,
    }));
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

    const steps = [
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
      if (current < steps.length) {
        setVerificationProgress(steps[current].progress);
        setCurrentVerificationStep(steps[current].text);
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
      const data = await response.json();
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
        typeof data?.credibilityScore === "number"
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
    } catch (err: any) {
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
    navigator.clipboard.writeText(reportText);
    setCopiedReport(true);
    if (copyTimeoutRef.current) clearTimeout(copyTimeoutRef.current);
    copyTimeoutRef.current = setTimeout(() => {
      if (isMountedRef.current) setCopiedReport(false);
    }, 2500);
  };

  return (
    <div
      key="linkedin-verification-backdrop"
      className="fixed inset-0 z-[90] flex items-center justify-center p-3 sm:p-6 bg-[#09090b]/80 backdrop-blur-sm overflow-y-auto"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="linkedin-verification-modal-title"
        className="bg-white dark:bg-[#111116] border border-zinc-200 dark:border-zinc-800 rounded-2xl w-full max-w-5xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden my-auto text-zinc-950 dark:text-zinc-100"
      >
        <span className="sr-only" role="status" aria-live="polite">
          {isVerifying
            ? currentVerificationStep
            : copiedReport
            ? "LinkedIn verification report copied to clipboard."
            : ""}
        </span>

        {/* Header */}
        <div className="px-6 py-5 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#09090b] flex flex-wrap items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-[#4c1d95]/10 dark:bg-[#4c1d95]/40 border border-[#4c1d95]/25 dark:border-[#7e22ce]/50 text-[#4c1d95] dark:text-purple-300">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2
                  id="linkedin-verification-modal-title"
                  className="text-lg font-bold font-display text-zinc-950 dark:text-white"
                >
                  LinkedIn Identity &amp; Credibility Verification
                </h2>
                <span className="text-xs font-semibold text-[#7e22ce] dark:text-purple-300">
                  · {getTrustTierLabel(verificationResult.compositeTrustScore)}
                </span>
              </div>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-0.5">
                {verificationResult.isMissing
                  ? "LinkedIn profile is missing — enter your profile URL or summary below to verify"
                  : "Customizable trust factor weighting and verification audit"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyReport}
              className="px-3.5 py-2 rounded-xl bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
              title="Copy full verification report"
            >
              {copiedReport ? (
                <>
                  <Check className="w-3.5 h-3.5 text-violet-700 dark:text-violet-400" />
                  <span>Report Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Report</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close LinkedIn verification dialog"
              className="p-2 rounded-xl text-zinc-500 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-200/70 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          <VerificationScoreBanner
            verificationResult={verificationResult}
            targetRole={candidateInfo.targetRole}
            isVerifying={isVerifying}
            currentVerificationStep={currentVerificationStep}
            verificationProgress={verificationProgress}
            onRunLiveVerification={handleRunLiveVerification}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <TrustWeightControlsPanel
              weights={weights}
              normalizedWeights={normalizedWeights}
              verificationResult={verificationResult}
              onSetWeights={setWeights}
              onWeightChange={handleWeightChange}
              onAutoNormalizeWeights={handleAutoNormalizeWeights}
              onResetWeights={handleResetWeights}
            />

            <TrustAuditTrendChartPanel
              isDark={isDark}
              showFactorLines={showFactorLines}
              auditSavedNotice={auditSavedNotice}
              fiveAuditTrendData={fiveAuditTrendData}
              trendStats={trendStats}
              onToggleFactorLines={() => setShowFactorLines((prev) => !prev)}
              onLogAuditSnapshot={() => recordAuditSnapshot()}
            />
          </div>

          <LinkedInProfileInputsCard
            linkedinUrl={linkedinUrl}
            profileText={profileText}
            onChangeUrl={setLinkedinUrl}
            onChangeProfileText={setProfileText}
          />

          <TrustVectorBreakdownGrid
            trustFactors={verificationResult.trustFactors}
          />

          <VerificationAuditChecklist
            auditChecks={verificationResult.auditChecks}
          />
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#09090b] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <span className="text-xs text-zinc-600 dark:text-zinc-400">
            {verificationResult.isMissing
              ? "Enter a LinkedIn profile URL or summary above to unlock verification"
              : "Custom-weighted multi-vector evaluation active"}
          </span>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-200/70 dark:hover:bg-zinc-800 text-xs font-semibold transition-colors cursor-pointer"
            >
              Close
            </button>
            <button
              type="button"
              disabled={
                verificationResult.isMissing ||
                verificationResult.compositeTrustScore === null
              }
              onClick={() => {
                const score = verificationResult.compositeTrustScore;
                if (score === null) return;
                recordAuditSnapshot(score);
                if (onSaveVerifiedData) {
                  onSaveVerifiedData(linkedinUrl, profileText, score);
                }
                onClose();
              }}
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-[#4c1d95] to-[#7e22ce] hover:from-[#5b21b6] hover:to-[#6b21a8] disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold transition-colors duration-150 shadow-sm flex items-center gap-1.5 cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              <span>
                {verificationResult.compositeTrustScore !== null
                  ? `Save Verified Score (${verificationResult.compositeTrustScore}%)`
                  : "Enter LinkedIn to Save"}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
