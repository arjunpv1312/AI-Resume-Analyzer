import React from "react";
import {
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Link2,
  RefreshCw,
  ExternalLink,
  Layers,
  FileText,
} from "lucide-react";
import { toSafeExternalHref } from "../utils/safeUrl";
import {
  TrustFactor,
  VerificationAuditCheck,
  VerificationResult,
} from "../utils/linkedinTrustEngine";

interface VerificationScoreBannerProps {
  verificationResult: VerificationResult;
  targetRole: string;
  isVerifying: boolean;
  currentVerificationStep: string;
  verificationProgress: number;
  onRunLiveVerification: () => void;
}

export const VerificationScoreBanner: React.FC<VerificationScoreBannerProps> = ({
  verificationResult,
  targetRole,
  isVerifying,
  currentVerificationStep,
  verificationProgress,
  onRunLiveVerification,
}) => {
  if (
    verificationResult.isMissing ||
    verificationResult.compositeTrustScore === null
  ) {
    return (
      <div className="p-6 rounded-2xl bg-zinc-50 dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <span className="text-xs font-bold uppercase tracking-wider text-[#7e22ce] dark:text-purple-300 block">
            LinkedIn Profile Missing
          </span>
          <h3 className="text-base font-bold text-zinc-950 dark:text-white">
            No LinkedIn Profile Connected
          </h3>
          <p className="text-xs text-zinc-600 dark:text-zinc-400 max-w-xl leading-relaxed">
            Your resume score is evaluated independently without any LinkedIn
            penalty. Enter your public{" "}
            <strong className="text-zinc-950 dark:text-white">
              linkedin.com/in/
            </strong>{" "}
            URL or paste your profile headline &amp; summary below to run a
            cross-check.
          </p>
        </div>
        <span className="px-3 py-1.5 rounded-lg bg-zinc-200/70 dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-800 text-xs font-mono font-bold text-zinc-700 dark:text-zinc-300 shrink-0">
          Status: Not Linked
        </span>
      </div>
    );
  }

  return (
    <div className="p-6 rounded-2xl bg-zinc-50 dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800 relative overflow-hidden">
      <div className="flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-6">
          <div className="relative flex items-center justify-center shrink-0">
            <svg className="w-28 h-28 transform -rotate-90">
              <circle
                cx="56"
                cy="56"
                r="48"
                stroke="currentColor"
                strokeWidth="8"
                className="text-zinc-200 dark:text-zinc-800"
                fill="transparent"
              />
              <circle
                cx="56"
                cy="56"
                r="48"
                stroke="currentColor"
                strokeWidth="8"
                strokeDasharray={301.6}
                strokeDashoffset={
                  301.6 - (301.6 * verificationResult.compositeTrustScore) / 100
                }
                strokeLinecap="round"
                className="text-[#7e22ce] dark:text-purple-500"
                fill="transparent"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-3xl font-extrabold font-mono tabular-nums text-zinc-950 dark:text-white">
                {verificationResult.compositeTrustScore}%
              </span>
              <span className="text-[9px] font-bold uppercase tracking-widest text-[#4c1d95] dark:text-purple-300">
                CREDIBILITY
              </span>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-bold text-[#4c1d95] dark:text-purple-300">
                Weighted Credibility Score
              </span>
              {verificationResult.weightDelta !== 0 && (
                <span className="font-mono font-bold tabular-nums text-zinc-600 dark:text-zinc-300">
                  ·{" "}
                  {verificationResult.weightDelta > 0
                    ? `+${verificationResult.weightDelta}`
                    : verificationResult.weightDelta}{" "}
                  pts from custom weights
                </span>
              )}
            </div>
            <h3 className="text-lg font-bold text-zinc-950 dark:text-white">
              {verificationResult.compositeTrustScore >= 85
                ? "High Authenticity & Verified Alignment"
                : verificationResult.compositeTrustScore >= 70
                ? "Strong Profile Congruence"
                : "Requires Identity Optimization"}
            </h3>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 max-w-md leading-relaxed">
              Cross-referenced against resume targeting{" "}
              <strong className="text-zinc-950 dark:text-white">
                {targetRole}
              </strong>
              . Adjust factor weights below to customize how Endorsements, Work
              History Consistency, and Education shape your score.
            </p>
          </div>
        </div>

        <div className="shrink-0 flex flex-col items-center md:items-end gap-2">
          <button
            type="button"
            onClick={onRunLiveVerification}
            disabled={isVerifying || verificationResult.isMissing}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#4c1d95] to-[#7e22ce] hover:from-[#5b21b6] hover:to-[#6b21a8] disabled:opacity-50 text-white font-bold text-xs tracking-wide transition-colors duration-150 flex items-center gap-2 shadow-sm cursor-pointer whitespace-nowrap"
          >
            {isVerifying ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Verifying Live...</span>
              </>
            ) : (
              <>
                <ShieldCheck className="w-4 h-4" />
                <span>Run Live Verification</span>
              </>
            )}
          </button>
          <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
            Updates score &amp; logs audit snapshot
          </span>
        </div>
      </div>

      {isVerifying && (
        <div className="mt-4 pt-4 border-t border-zinc-200 dark:border-zinc-800 space-y-2">
          <div className="flex justify-between text-xs text-[#4c1d95] dark:text-purple-300 font-semibold tabular-nums">
            <span>{currentVerificationStep}</span>
            <span>{verificationProgress}%</span>
          </div>
          <div className="h-1.5 w-full bg-zinc-200 dark:bg-zinc-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#4c1d95] to-[#7e22ce] rounded-full transition-all duration-150"
              style={{ width: `${verificationProgress}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
};

interface LinkedInProfileInputsCardProps {
  linkedinUrl: string;
  profileText: string;
  onChangeUrl: (value: string) => void;
  onChangeProfileText: (value: string) => void;
}

export const LinkedInProfileInputsCard: React.FC<
  LinkedInProfileInputsCardProps
> = ({ linkedinUrl, profileText, onChangeUrl, onChangeProfileText }) => {
  const safeHref = toSafeExternalHref(linkedinUrl);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 p-5 rounded-xl bg-zinc-50 dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800">
      <div className="lg:col-span-5 space-y-3">
        <span className="text-xs font-bold text-zinc-950 dark:text-white flex items-center gap-1.5">
          <Link2 className="w-4 h-4 text-violet-700 dark:text-violet-400" />
          LinkedIn Profile Coordinates
        </span>
        <div>
          <label
            htmlFor="linkedin-public-profile-url"
            className="text-[11px] font-semibold text-zinc-600 dark:text-zinc-400 block mb-1"
          >
            Public Profile URL:
          </label>
          <div className="relative">
            <input
              id="linkedin-public-profile-url"
              type="text"
              placeholder="https://linkedin.com/in/username"
              value={linkedinUrl}
              onChange={(e) => onChangeUrl(e.target.value)}
              className="w-full bg-white dark:bg-[#111116] border border-zinc-200 dark:border-zinc-700 rounded-xl px-3 py-2 text-xs text-zinc-950 dark:text-white placeholder-zinc-400 outline-none focus:border-violet-600"
            />
            {safeHref ? (
              <a
                href={safeHref}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Open LinkedIn profile in new tab"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-violet-700 dark:hover:text-violet-300 p-1"
                title="Open LinkedIn profile"
              >
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            ) : null}
          </div>
        </div>

        <span className="text-[11px] text-zinc-600 dark:text-zinc-400 leading-normal block">
          Connect your public profile to verify headline seniority, company
          tenures, education credentials, and skill vectors.
        </span>
      </div>

      <div className="lg:col-span-7 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor="linkedin-profile-text-input"
            className="text-xs font-bold text-zinc-950 dark:text-white flex items-center gap-1.5"
          >
            <FileText className="w-4 h-4 text-violet-700 dark:text-violet-400" />
            LinkedIn Experience, Education &amp; Endorsements Text (Optional)
          </label>
          <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
            Paste About, Experience, or Education text
          </span>
        </div>
        <textarea
          id="linkedin-profile-text-input"
          rows={3}
          placeholder="Paste your LinkedIn headline, work history, education, or skill endorsements here to perform deep concordance checking..."
          value={profileText}
          onChange={(e) => onChangeProfileText(e.target.value)}
          className="w-full bg-white dark:bg-[#111116] border border-zinc-200 dark:border-zinc-700 rounded-xl p-2.5 text-xs text-zinc-900 dark:text-zinc-200 placeholder-zinc-400 outline-none focus:border-violet-600 leading-relaxed"
        />
      </div>
    </div>
  );
};

export const TrustVectorBreakdownGrid: React.FC<{
  trustFactors: TrustFactor[];
}> = ({ trustFactors }) => (
  <div className="space-y-3">
    <div className="flex items-center justify-between">
      <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-700 dark:text-zinc-300 flex items-center gap-2">
        <Layers className="w-4 h-4 text-violet-700 dark:text-violet-400" />
        Weighted Trust Vector Breakdown
      </h3>
      <span className="text-xs text-zinc-500 dark:text-zinc-400 font-mono tabular-nums">
        Total Effective Weight: 100%
      </span>
    </div>

    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {trustFactors.map((factor, idx) => (
        <div
          key={`tf-${factor.name}-${idx}`}
          className="p-4 rounded-xl bg-zinc-50 dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800 space-y-3"
        >
          <div className="flex items-start justify-between gap-2">
            <span className="text-xs font-bold text-zinc-950 dark:text-white leading-snug">
              {factor.name}
            </span>
            <span className="text-[11px] font-mono font-bold tabular-nums text-violet-700 dark:text-violet-300 shrink-0">
              {factor.weight}
            </span>
          </div>

          <div className="flex items-baseline justify-between">
            <div>
              <span className="text-2xl font-extrabold font-mono tabular-nums text-zinc-950 dark:text-white">
                {factor.score}%
              </span>
              <span className="text-[11px] font-mono tabular-nums text-zinc-500 dark:text-zinc-400 ml-1.5">
                (+{factor.weightedContribution})
              </span>
            </div>
            <span
              className={`text-[11px] font-bold flex items-center gap-1 ${
                factor.status === "verified"
                  ? "text-violet-700 dark:text-violet-300"
                  : "text-rose-700 dark:text-rose-400"
              }`}
            >
              {factor.status === "verified" ? (
                <CheckCircle2 className="w-3 h-3" />
              ) : (
                <AlertCircle className="w-3 h-3" />
              )}
              <span className="capitalize">{factor.status}</span>
            </span>
          </div>

          <div className="w-full bg-zinc-200 dark:bg-zinc-800 h-1.5 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                factor.score >= 80
                  ? "bg-violet-700 dark:bg-violet-500"
                  : factor.score >= 60
                  ? "bg-purple-600 dark:bg-purple-400"
                  : "bg-rose-600 dark:bg-rose-500"
              }`}
              style={{ width: `${factor.score}%` }}
            />
          </div>

          <p className="text-[11px] text-zinc-600 dark:text-zinc-400 leading-snug">
            {factor.description}
          </p>
        </div>
      ))}
    </div>
  </div>
);

export const VerificationAuditChecklist: React.FC<{
  auditChecks: VerificationAuditCheck[];
}> = ({ auditChecks }) => (
  <div className="p-5 rounded-xl bg-zinc-50 dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800 space-y-3">
    <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-800 dark:text-zinc-200 flex items-center gap-2">
      <CheckCircle2 className="w-4 h-4 text-violet-700 dark:text-violet-400" />
      Live Verification Audit Checklist
    </h3>

    <div className="divide-y divide-zinc-200 dark:divide-zinc-800 space-y-1">
      {auditChecks.map((check, idx) => (
        <div
          key={`audit-${check.title || idx}-${idx}`}
          className="pt-2.5 pb-1.5 flex items-center justify-between gap-4 text-xs"
        >
          <div className="flex items-center gap-2.5">
            <div
              className={`p-1 rounded-full ${
                check.passed
                  ? "bg-violet-100 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300"
                  : "bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-400"
              }`}
            >
              {check.passed ? (
                <CheckCircle2 className="w-3.5 h-3.5" />
              ) : (
                <AlertCircle className="w-3.5 h-3.5" />
              )}
            </div>
            <span className="font-semibold text-zinc-900 dark:text-zinc-200">
              {check.title}
            </span>
          </div>
          <span className="text-[11px] text-zinc-600 dark:text-zinc-400 text-right font-mono tabular-nums">
            {check.details}
          </span>
        </div>
      ))}
    </div>
  </div>
);
