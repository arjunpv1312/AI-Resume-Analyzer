import React from "react";
import {
  CheckCircle2,
  Compass,
  ExternalLink,
  RefreshCw,
  Share2,
  ShieldCheck,
  Unlink,
  UserCheck,
} from "lucide-react";
import {
  clampPct,
  GRANULAR_STEPS,
  type GranularStepKey,
} from "../utils/linkedinConnectHelpers";

interface LinkedInConnectedBannerProps {
  linkedinUrl: string;
  safeConnectedHref: string | null;
}

export const LinkedInConnectedBanner: React.FC<LinkedInConnectedBannerProps> = ({
  linkedinUrl,
  safeConnectedHref,
}) => (
  <div className="mb-5 p-4 rounded-xl bg-violet-50 dark:bg-violet-950/30 border border-violet-200 dark:border-violet-800/50 flex items-center justify-between gap-3">
    <div className="min-w-0">
      <p className="text-xs font-bold text-zinc-950 dark:text-white flex items-center gap-1.5">
        <UserCheck className="w-4 h-4 text-violet-700 dark:text-violet-400" />
        Currently Connected
      </p>
      <p className="text-[11px] text-violet-700 dark:text-violet-300 font-mono truncate max-w-[240px] sm:max-w-xs mt-0.5">
        {linkedinUrl}
      </p>
    </div>
    {safeConnectedHref ? (
      <a
        href={safeConnectedHref}
        target="_blank"
        rel="noopener noreferrer"
        className="text-xs font-semibold text-zinc-700 dark:text-zinc-200 hover:text-zinc-950 dark:hover:text-white flex items-center gap-1 bg-white dark:bg-zinc-900 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 shrink-0"
      >
        View <ExternalLink className="w-3 h-3" />
      </a>
    ) : null}
  </div>
);

interface LinkedInModalActionFooterProps {
  isCurrentlyConnected: boolean;
  onDisconnect: () => void;
  onClose: () => void;
  onSave: () => void;
}

export const LinkedInModalActionFooter: React.FC<LinkedInModalActionFooterProps> = ({
  isCurrentlyConnected,
  onDisconnect,
  onClose,
  onSave,
}) => (
  <div className="flex items-center gap-3 pt-4 border-t border-zinc-200 dark:border-zinc-800">
    {isCurrentlyConnected ? (
      <>
        <button
          type="button"
          onClick={onDisconnect}
          className="px-4 py-2.5 rounded-xl border border-rose-200 dark:border-rose-800/60 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-700 dark:text-rose-400 text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer"
        >
          <Unlink className="w-4 h-4" /> Disconnect
        </button>
        <button
          type="button"
          onClick={onSave}
          className="flex-1 py-2.5 px-6 rounded-xl bg-gradient-to-r from-violet-700 to-purple-700 hover:from-violet-600 hover:to-purple-600 text-white font-bold text-xs tracking-wide transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer"
        >
          <CheckCircle2 className="w-4 h-4" /> Update LinkedIn
        </button>
      </>
    ) : (
      <>
        <button
          type="button"
          onClick={onClose}
          className="px-5 py-2.5 rounded-xl bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 text-xs font-semibold transition-colors cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={onSave}
          className="flex-1 py-2.5 px-6 rounded-xl bg-gradient-to-r from-violet-700 to-purple-700 hover:from-violet-600 hover:to-purple-600 text-white font-bold text-xs tracking-wide transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer"
        >
          <ShieldCheck className="w-4 h-4" /> Connect & Save
        </button>
      </>
    )}
  </div>
);

interface LinkedInImportProgressCardProps {
  importStep: GranularStepKey | "complete" | "idle";
  importProgress: number;
  completedSteps: GranularStepKey[];
}

export const LinkedInImportProgressCard: React.FC<LinkedInImportProgressCardProps> = ({
  importStep,
  importProgress,
  completedSteps,
}) => {
  const safeProgress = clampPct(importProgress);

  return (
    <div className="p-4 rounded-xl bg-zinc-50 dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800 space-y-3 overflow-hidden">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="h-7 w-7 rounded-lg bg-violet-100 dark:bg-violet-950/60 border border-violet-200 dark:border-violet-800/60 flex items-center justify-center text-violet-700 dark:text-violet-300 shrink-0">
            {importStep === "complete" ? (
              <CheckCircle2 className="w-4 h-4" />
            ) : (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            )}
          </div>
          <div>
            <h4 className="text-xs font-bold text-zinc-950 dark:text-white">
              {importStep === "complete"
                ? "Import Complete"
                : importStep === "fetching"
                ? "Fetching Profile Data..."
                : importStep === "syncing"
                ? "Syncing Metrics..."
                : "Validating Experience..."}
            </h4>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              {importStep === "complete"
                ? "LinkedIn data verified and synchronized"
                : `Step ${
                    importStep === "fetching"
                      ? "1"
                      : importStep === "syncing"
                      ? "2"
                      : "3"
                  } of 3`}
            </p>
          </div>
        </div>
        <span className="text-base font-mono font-bold tabular-nums text-violet-700 dark:text-violet-300">
          {safeProgress}%
        </span>
      </div>

      <div
        role="progressbar"
        aria-valuenow={safeProgress}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="LinkedIn profile import progress"
        className="w-full h-1.5 bg-zinc-200 dark:bg-zinc-800 rounded-full overflow-hidden"
      >
        <div
          className="h-full bg-gradient-to-r from-[#4c1d95] to-[#7e22ce] rounded-full transition-[width] duration-150"
          style={{ width: `${safeProgress}%` }}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
        {GRANULAR_STEPS.map((step, idx) => {
          const isDone =
            completedSteps.includes(step.key) || importStep === "complete";
          const isCurrent = importStep === step.key && !isDone;
          return (
            <div
              key={step.key}
              className={`p-2.5 rounded-lg border text-left ${
                isDone || isCurrent
                  ? "bg-violet-50 dark:bg-violet-950/40 border-violet-300 dark:border-violet-700/60"
                  : "bg-white dark:bg-[#111116] border-zinc-200 dark:border-zinc-800 text-zinc-500"
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] font-mono font-bold text-zinc-500 dark:text-zinc-400">
                  Step 0{idx + 1}
                </span>
                {isDone ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-violet-700 dark:text-violet-400 shrink-0" />
                ) : isCurrent ? (
                  <RefreshCw className="w-3 h-3 text-violet-600 dark:text-violet-400 animate-spin shrink-0" />
                ) : (
                  <div className="w-2 h-2 rounded-full bg-zinc-300 dark:bg-zinc-700" />
                )}
              </div>
              <div className="text-[11px] font-bold text-zinc-900 dark:text-zinc-100">
                {step.label}
              </div>
              <div className="text-[10px] text-zinc-500 dark:text-zinc-400 line-clamp-1 mt-0.5">
                {step.description}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

interface LinkedInTrustScorePanelProps {
  credibilityScore: number | null;
  trustReport: any | null;
  isVerifyingTrust: boolean;
  onVerifyTrustScore: () => void;
  onTakeTour?: () => void;
}

export const LinkedInTrustScorePanel: React.FC<LinkedInTrustScorePanelProps> = ({
  credibilityScore,
  trustReport,
  isVerifyingTrust,
  onVerifyTrustScore,
  onTakeTour,
}) => {
  const safeScore = credibilityScore !== null ? clampPct(credibilityScore) : null;

  return (
    <div className="p-4 rounded-xl bg-zinc-50 dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-xs font-bold text-zinc-950 dark:text-white flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-violet-700 dark:text-violet-400" />
            <span>Real-Time Profile vs. Resume Verification</span>
          </div>
          <p className="text-[11px] text-zinc-600 dark:text-zinc-400 mt-0.5">
            Cross-check public identity, role seniority, timeline, and skills.
          </p>
        </div>
        <button
          type="button"
          onClick={onVerifyTrustScore}
          disabled={isVerifyingTrust}
          className="px-3.5 py-2 rounded-xl bg-violet-700 hover:bg-violet-600 text-white text-xs font-bold transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
        >
          <ShieldCheck
            className={`w-3.5 h-3.5 ${isVerifyingTrust ? "animate-spin" : ""}`}
          />
          <span>
            {isVerifyingTrust ? "Verifying..." : "Compute Trust Score"}
          </span>
        </button>
      </div>

      {safeScore !== null && (
        <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-400">
              <span className="font-semibold text-zinc-950 dark:text-white">
                Credibility Score
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-violet-700 dark:text-violet-300 font-semibold">
                {trustReport?.credibilityTier ||
                  (safeScore >= 85
                    ? "Verified High Credibility"
                    : safeScore >= 70
                    ? "Strong Profile Credibility"
                    : "Moderate Credibility")}
              </span>
            </div>
            <span className="text-lg font-mono font-bold tabular-nums text-violet-700 dark:text-violet-300">
              {safeScore}%
            </span>
          </div>

          <div
            role="progressbar"
            aria-valuenow={safeScore}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="LinkedIn credibility score"
            className="w-full h-1.5 bg-zinc-200 dark:bg-zinc-800 rounded-full overflow-hidden"
          >
            <div
              className="h-full bg-gradient-to-r from-violet-700 to-purple-500 rounded-full transition-all duration-500"
              style={{ width: `${safeScore}%` }}
            />
          </div>

          {trustReport?.trustFactors && (
            <div className="grid grid-cols-2 gap-2 pt-1">
              {trustReport.trustFactors.map((tf: any, idx: number) => (
                <div
                  key={`modal-tf-${tf.name}-${idx}`}
                  className="flex items-center justify-between text-[11px] text-zinc-600 dark:text-zinc-400 bg-white dark:bg-[#111116] px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800"
                >
                  <span className="truncate pr-2">
                    {tf.name.split(" ")[0]}
                  </span>
                  <span className="font-mono font-semibold tabular-nums text-zinc-950 dark:text-white">
                    {clampPct(tf.score)}%
                  </span>
                </div>
              ))}
            </div>
          )}

          <div className="mt-3 p-3 rounded-xl bg-violet-50 dark:bg-violet-950/30 border border-violet-200 dark:border-violet-800/50 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-violet-100 dark:bg-violet-900/60 border border-violet-200 dark:border-violet-800 flex items-center justify-center text-violet-700 dark:text-violet-300 shrink-0">
                <Share2 className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-bold text-zinc-950 dark:text-white">
                  Verified Trust Score Ready
                </div>
                <p className="text-[11px] text-zinc-600 dark:text-zinc-400">
                  Launch the Share Card studio or interactive guide.
                </p>
              </div>
            </div>
            {onTakeTour && (
              <button
                type="button"
                onClick={onTakeTour}
                className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-violet-700 to-purple-700 hover:from-violet-600 hover:to-purple-600 text-white font-bold text-xs transition-all flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
              >
                <Compass className="w-3.5 h-3.5" />
                <span>Take Tour</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
