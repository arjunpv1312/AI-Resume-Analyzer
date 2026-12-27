import React, { useEffect } from "react";
import { X, ShieldCheck, Copy, Check } from "lucide-react";
import {
  getTrustTierLabel,
  TrustWeights,
  VerificationAuditEntry,
} from "../utils/linkedinTrustEngine";
import { useLinkedInVerificationState } from "../hooks/useLinkedInVerificationState";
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
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  const {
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
  } = useLinkedInVerificationState({
    isOpen,
    resumeData,
    resumeText,
    initialLinkedinUrl,
    initialLinkedinData,
    onSaveVerifiedData,
  });

  if (!isOpen) return null;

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
