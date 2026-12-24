import React, { lazy, Suspense } from "react";
import { ArrowRight, Download, Edit2, Loader2, Share2, ShieldCheck } from "lucide-react";
import { GlassCard } from "./ScorecardPrimitives";
import { VerifiedTrustBadgeCard } from "./VerifiedTrustBadgeCard";
import { clampScorePct } from "./ScorecardReasoningPanels";
import { toSafeExternalHref } from "../utils/safeUrl";
import type { AnalysisResult } from "../types";

const LinkedInConnectionNetwork = lazy(() =>
  import("./LinkedInConnectionNetwork").then((m) => ({
    default: m.LinkedInConnectionNetwork,
  }))
);

const LazyPanelFallback = () => (
  <div className="h-40 w-full rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/40 flex items-center justify-center">
    <Loader2 className="h-5 w-5 animate-spin text-violet-600 dark:text-violet-400" />
  </div>
);

const LinkedInIcon: React.FC = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
  </svg>
);

interface ScorecardLinkedInSectionProps {
  result: AnalysisResult;
  file: File | null;
  hasLinkedInConnected: boolean;
  linkedinUrl: string;
  linkedInTrustScore: number | null;
  linkedInTrustReport: any | null;
  isVerifyingLinkedInTrust: boolean;
  linkedInSubView: "network" | "trust";
  setLinkedInSubView: React.Dispatch<React.SetStateAction<"network" | "trust">>;
  isDownloadingNetworkDossier: boolean;
  networkDossierSuccess: boolean;
  onOpenConnectLinkedInModal: () => void;
  onOpenLinkedInVerificationModal: () => void;
  onOpenShareTrustScore: () => void;
  onOpenWalkthrough: () => void;
  onVerifyLinkedInTrust: (customUrl?: string, customData?: string) => void;
  onDownloadNetworkDossier: () => void;
}

export const ScorecardLinkedInSection: React.FC<ScorecardLinkedInSectionProps> = ({
  result,
  file,
  hasLinkedInConnected,
  linkedinUrl,
  linkedInTrustScore,
  linkedInTrustReport,
  isVerifyingLinkedInTrust,
  linkedInSubView,
  setLinkedInSubView,
  isDownloadingNetworkDossier,
  networkDossierSuccess,
  onOpenConnectLinkedInModal,
  onOpenLinkedInVerificationModal,
  onOpenShareTrustScore,
  onOpenWalkthrough,
  onVerifyLinkedInTrust,
  onDownloadNetworkDossier,
}) => {
  const clampedTrustScore = linkedInTrustScore !== null ? clampScorePct(linkedInTrustScore) : null;
  const candidateName =
    linkedInTrustReport?.candidateName ||
    (file ? file.name.replace(/\.[^/.]+$/, "") : "Candidate");
  const targetRole = result.careerPath?.topRole || "Target Role";

  return (
    <div id="linkedin-network">
      {!hasLinkedInConnected ? (
        <GlassCard className="p-6 border border-zinc-200 dark:border-zinc-800">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="h-11 w-11 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex items-center justify-center text-zinc-600 dark:text-zinc-400 shrink-0">
                <LinkedInIcon />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-sm font-black text-zinc-950 dark:text-white uppercase tracking-wider">
                    LinkedIn Profile: Missing (Not Linked)
                  </h3>
                  <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-800">
                    Excluded From Score
                  </span>
                </div>
                <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1 leading-relaxed max-w-2xl">
                  No LinkedIn URL or profile text was provided. LinkedIn consistency checks are skipped and excluded with zero penalty to your resume score.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenConnectLinkedInModal}
              className="px-4 py-2.5 rounded-xl bg-[#4c1d95] hover:bg-[#7e22ce] text-white text-xs font-bold uppercase tracking-wider transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0"
            >
              Connect LinkedIn
            </button>
          </div>
        </GlassCard>
      ) : (
        <GlassCard className="p-6 border border-zinc-200 dark:border-zinc-800 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-[#4c1d95] dark:text-purple-400 shrink-0">
                <LinkedInIcon />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-black text-zinc-950 dark:text-white uppercase tracking-tight">
                    LinkedIn Profile Sync
                  </h3>
                  <span className="px-2 py-0.5 rounded bg-purple-500/15 text-[#4c1d95] dark:text-purple-300 border border-purple-500/30 text-[10px] font-bold uppercase tracking-wider">
                    Connected
                  </span>
                </div>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  Cross-checking resume claims against your attached LinkedIn profile.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {(() => {
                const safeHref = toSafeExternalHref(linkedinUrl);
                return safeHref ? (
                  <a
                    href={safeHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-[#4c1d95] dark:text-purple-300 bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 transition-colors duration-150 font-mono flex items-center gap-1.5"
                  >
                    <span>
                      in/{linkedinUrl.replace(/^https?:\/\/(www\.)?linkedin\.com\/(in\/)?/i, "").replace(/\/+$/, "")}
                    </span>
                    <ArrowRight className="w-3 h-3 -rotate-45" />
                  </a>
                ) : null;
              })()}
              <button
                type="button"
                onClick={onOpenConnectLinkedInModal}
                className="text-xs text-zinc-700 dark:text-zinc-300 bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 transition-colors duration-150 flex items-center gap-1.5 cursor-pointer"
              >
                <Edit2 className="w-3 h-3 text-[#7e22ce] dark:text-purple-400" />
                <span>Manage Sync</span>
              </button>
              <button
                type="button"
                onClick={() => onVerifyLinkedInTrust()}
                disabled={isVerifyingLinkedInTrust}
                className="text-xs text-white bg-[#4c1d95] hover:bg-[#7e22ce] px-3.5 py-1.5 rounded-xl transition-colors duration-150 flex items-center gap-1.5 cursor-pointer whitespace-nowrap disabled:opacity-50 font-bold"
              >
                <ShieldCheck className={`w-3.5 h-3.5 ${isVerifyingLinkedInTrust ? "animate-spin" : ""}`} />
                <span>{isVerifyingLinkedInTrust ? "Verifying..." : "Verify Trust Score"}</span>
                {clampedTrustScore !== null && (
                  <span className="font-mono font-bold tabular-nums ml-1">{clampedTrustScore}%</span>
                )}
              </button>
              <button
                id="share-trust-score-linkedin-btn"
                type="button"
                onClick={onOpenShareTrustScore}
                className="text-xs text-zinc-800 dark:text-zinc-200 bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 transition-colors duration-150 flex items-center gap-1.5 cursor-pointer whitespace-nowrap font-bold"
              >
                <Share2 className="w-3.5 h-3.5 text-[#7e22ce] dark:text-purple-400" />
                <span>Share Trust Score</span>
              </button>
              <button
                type="button"
                onClick={onDownloadNetworkDossier}
                disabled={isDownloadingNetworkDossier}
                className="text-xs text-zinc-800 dark:text-zinc-200 bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 transition-colors duration-150 flex items-center gap-1.5 cursor-pointer whitespace-nowrap font-bold disabled:opacity-50"
              >
                <Download className="w-3.5 h-3.5 text-[#7e22ce] dark:text-purple-400" />
                <span>
                  {networkDossierSuccess
                    ? "Saved PDF"
                    : isDownloadingNetworkDossier
                      ? "Exporting..."
                      : "Download PDF Dossier"}
                </span>
              </button>
            </div>
          </div>

          {clampedTrustScore !== null && (
            <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-900/80 border border-purple-500/30 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs text-zinc-700 dark:text-zinc-300">
                  <ShieldCheck className="w-4 h-4 text-[#7e22ce] dark:text-purple-400 shrink-0" />
                  <span className="font-bold text-zinc-950 dark:text-white">Credibility Score</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#4c1d95] dark:text-purple-300 font-semibold">
                    {linkedInTrustReport?.credibilityTier ||
                      (clampedTrustScore >= 85
                        ? "Verified High Credibility"
                        : clampedTrustScore >= 70
                          ? "Strong Profile Credibility"
                          : "Moderate Credibility")}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-base font-mono font-bold tabular-nums text-[#4c1d95] dark:text-purple-400">
                    {clampedTrustScore}% Credibility
                  </span>
                  <button
                    type="button"
                    onClick={onOpenLinkedInVerificationModal}
                    className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white bg-white dark:bg-zinc-950 px-2.5 py-1 rounded-lg border border-zinc-200 dark:border-zinc-800 transition-colors duration-150 cursor-pointer whitespace-nowrap"
                  >
                    Detailed Audit
                  </button>
                </div>
              </div>
              <div
                className="w-full h-1.5 bg-zinc-200 dark:bg-zinc-800 rounded-full overflow-hidden"
                role="progressbar"
                aria-label="LinkedIn credibility score"
                aria-valuenow={clampedTrustScore}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className="h-full bg-[#7e22ce] rounded-full transition-all duration-150"
                  style={{ width: `${clampedTrustScore}%` }}
                />
              </div>
              {linkedInTrustReport?.verificationSummary && (
                <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  {linkedInTrustReport.verificationSummary}
                </p>
              )}
            </div>
          )}

          <div className="flex items-center gap-1 p-1 bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl w-fit">
            <button
              type="button"
              aria-pressed={linkedInSubView === "trust"}
              onClick={() => setLinkedInSubView("trust")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors duration-150 cursor-pointer ${
                linkedInSubView === "trust"
                  ? "bg-[#4c1d95] text-white"
                  : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white"
              }`}
            >
              Profile Trust Audit
            </button>
            <button
              type="button"
              aria-pressed={linkedInSubView === "network"}
              onClick={() => setLinkedInSubView("network")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors duration-150 cursor-pointer ${
                linkedInSubView === "network"
                  ? "bg-[#4c1d95] text-white"
                  : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white"
              }`}
            >
              Referral Network Graph
            </button>
          </div>

          {linkedInSubView === "trust" ? (
            <VerifiedTrustBadgeCard
              credibilityScore={linkedInTrustScore}
              credibilityTier={linkedInTrustReport?.credibilityTier}
              linkedinUrl={linkedinUrl}
              candidateName={candidateName}
              targetRole={targetRole}
              trustFactors={linkedInTrustReport?.trustFactors}
              isVerifying={isVerifyingLinkedInTrust}
              onVerifyNow={() => onVerifyLinkedInTrust()}
              onOpenVerificationModal={onOpenLinkedInVerificationModal}
              onShareTrustScore={onOpenShareTrustScore}
              onOpenWalkthrough={onOpenWalkthrough}
            />
          ) : (
            <Suspense fallback={<LazyPanelFallback />}>
              <LinkedInConnectionNetwork
                candidateName={candidateName}
                targetRole={targetRole}
                linkedinUrl={linkedinUrl}
                trustScore={linkedInTrustScore}
                height={480}
              />
            </Suspense>
          )}

          {result.linkedinComparison?.hasLinkedIn && (
            <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800 space-y-5">
              <div className="grid md:grid-cols-2 gap-6">
                <div className="bg-zinc-50 dark:bg-zinc-950/60 p-4 rounded-xl border border-zinc-200 dark:border-zinc-800">
                  <h4 className="text-[10px] font-black text-zinc-500 dark:text-zinc-400 uppercase tracking-widest mb-1.5">
                    Resume Headline
                  </h4>
                  <p className="text-zinc-950 dark:text-white text-sm font-bold">
                    {result.linkedinComparison.resumeHeadline}
                  </p>
                </div>
                <div className="bg-purple-500/10 p-4 rounded-xl border border-purple-500/25">
                  <h4 className="text-[10px] font-black text-[#4c1d95] dark:text-purple-300 uppercase tracking-widest mb-1.5">
                    LinkedIn Headline
                  </h4>
                  <p className="text-zinc-950 dark:text-white text-sm font-bold">
                    {result.linkedinComparison.linkedinHeadline}
                  </p>
                </div>
              </div>
              {result.linkedinComparison.matchAnalysis && (
                <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  {result.linkedinComparison.matchAnalysis}
                </p>
              )}
            </div>
          )}
        </GlassCard>
      )}
    </div>
  );
};
