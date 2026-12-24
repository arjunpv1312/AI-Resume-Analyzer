import React from "react";
import { Globe, ShieldCheck, X, Zap } from "lucide-react";
import { toSafeExternalHref } from "../utils/safeUrl";
import type { PortfolioVerificationState } from "./LandingWorkspace";

const PARTNER_INTERVIEW_COACH_URL = "https://interviewcoach-969933961049.asia-southeast1.run.app";

export function clampTrustPct(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(100, Math.max(0, Math.round(value)));
}

const LinkedInMark: React.FC<{ className?: string; size?: number }> = ({
  className = "",
  size = 20,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
    className={className}
  >
    <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
  </svg>
);

interface LandingProfileSyncPanelProps {
  linkedinUrl: string;
  setLinkedinUrl: React.Dispatch<React.SetStateAction<string>>;
  setLinkedinData: React.Dispatch<React.SetStateAction<string>>;
  linkedInTrustScore: number | null;
  setLinkedInTrustScore: React.Dispatch<React.SetStateAction<number | null>>;
  linkedInTrustReport: any | null;
  setLinkedInTrustReport: React.Dispatch<React.SetStateAction<any | null>>;
  isVerifyingLinkedInTrust: boolean;
  portfolioUrl: string;
  setPortfolioUrl: React.Dispatch<React.SetStateAction<string>>;
  portfolioVerification: PortfolioVerificationState | null;
  setPortfolioVerification: React.Dispatch<React.SetStateAction<PortfolioVerificationState | null>>;
  isVerifyingPortfolio: boolean;
  onVerifyLinkedInTrust: (customUrl?: string, customData?: string) => void;
  onVerifyPortfolioLink: (customUrl?: string) => void;
  onOpenConnectLinkedInModal: () => void;
  onOpenLinkedInVerificationModal: () => void;
}

export const LandingProfileSyncPanel: React.FC<LandingProfileSyncPanelProps> = ({
  linkedinUrl,
  setLinkedinUrl,
  setLinkedinData,
  linkedInTrustScore,
  setLinkedInTrustScore,
  linkedInTrustReport,
  setLinkedInTrustReport,
  isVerifyingLinkedInTrust,
  portfolioUrl,
  setPortfolioUrl,
  portfolioVerification,
  setPortfolioVerification,
  isVerifyingPortfolio,
  onVerifyLinkedInTrust,
  onVerifyPortfolioLink,
  onOpenConnectLinkedInModal,
  onOpenLinkedInVerificationModal,
}) => {
  const clampedTrustScore =
    linkedInTrustScore !== null ? clampTrustPct(linkedInTrustScore) : null;

  return (
    <div className="mt-4 border-t border-zinc-200 dark:border-zinc-800 pt-4 space-y-3">
      <div className="group relative w-full">
        {linkedinUrl ? (
          <div className="w-full flex flex-col gap-2.5 p-3 rounded-xl border border-violet-500/35 bg-violet-500/5 dark:bg-violet-950/20 transition-all">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={onOpenConnectLinkedInModal}
                className="flex items-center gap-3 text-left overflow-hidden flex-1 cursor-pointer"
              >
                <LinkedInMark className="shrink-0 text-violet-700 dark:text-violet-400" size={20} />
                <div className="overflow-hidden">
                  <div className="flex items-center gap-2 text-xs text-zinc-950 dark:text-white">
                    <span className="font-bold tracking-wide">LinkedIn Connected</span>
                    <span aria-hidden="true" className="text-zinc-400">·</span>
                    <span className="text-violet-700 dark:text-violet-400 font-semibold text-[11px]">
                      Active
                    </span>
                  </div>
                  <p className="text-[10px] text-zinc-600 dark:text-zinc-400 font-mono truncate max-w-[180px] sm:max-w-xs">
                    {linkedinUrl.replace(/^https?:\/\/(www\.)?linkedin\.com\//i, "")}
                  </p>
                </div>
              </button>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => onVerifyLinkedInTrust()}
                  disabled={isVerifyingLinkedInTrust}
                  className="text-[11px] font-bold text-violet-800 dark:text-violet-300 hover:text-violet-950 dark:hover:text-white bg-violet-500/15 hover:bg-violet-500/25 px-3 py-1.5 rounded-lg border border-violet-500/35 transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-50"
                  title="Perform real-time verification of LinkedIn profile data against resume content"
                >
                  <ShieldCheck
                    className={`w-3.5 h-3.5 text-violet-700 dark:text-violet-400 ${isVerifyingLinkedInTrust ? "animate-spin" : ""}`}
                  />
                  <span>{isVerifyingLinkedInTrust ? "Verifying..." : "LinkedIn Trust Score"}</span>
                  {clampedTrustScore !== null && (
                    <span className="font-mono font-bold tabular-nums text-zinc-950 dark:text-white ml-0.5">
                      {clampedTrustScore}%
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={onOpenConnectLinkedInModal}
                  className="text-[11px] font-semibold text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 px-2.5 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 transition-all whitespace-nowrap cursor-pointer"
                >
                  Manage
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setLinkedinUrl("");
                    setLinkedinData("");
                    setLinkedInTrustScore(null);
                    setLinkedInTrustReport(null);
                    sessionStorage.removeItem("current_linkedin_trust_score");
                    sessionStorage.removeItem("current_linkedin_trust_report");
                  }}
                  className="p-1.5 text-zinc-500 dark:text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-all cursor-pointer"
                  title="Disconnect LinkedIn profile"
                  aria-label="Disconnect LinkedIn profile"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row items-stretch gap-2">
            <button
              type="button"
              onClick={onOpenConnectLinkedInModal}
              className="flex-1 flex items-center justify-center gap-2.5 py-3 px-4 rounded-xl border transition-colors duration-150 bg-zinc-100 hover:bg-zinc-200/80 dark:bg-zinc-900 dark:hover:bg-zinc-800 border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 cursor-pointer whitespace-nowrap"
            >
              <LinkedInMark className="shrink-0 text-purple-800 dark:text-purple-400" size={16} />
              <span className="text-xs font-bold tracking-wide">Connect LinkedIn Profile</span>
            </button>
            <button
              type="button"
              onClick={() => onVerifyLinkedInTrust()}
              disabled={isVerifyingLinkedInTrust}
              className="px-4 py-3 rounded-xl bg-violet-500/15 hover:bg-violet-500/25 border border-violet-500/35 text-violet-800 dark:text-violet-300 hover:text-violet-950 dark:hover:text-white text-xs font-bold transition-all flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
              title="Verify public LinkedIn profile data against your resume content in real time"
            >
              <ShieldCheck
                className={`w-4 h-4 text-violet-700 dark:text-violet-400 ${isVerifyingLinkedInTrust ? "animate-spin" : ""}`}
              />
              <span>{isVerifyingLinkedInTrust ? "Verifying..." : "LinkedIn Trust Score"}</span>
              {clampedTrustScore !== null && (
                <span className="font-mono font-bold tabular-nums text-zinc-950 dark:text-white">
                  {clampedTrustScore}%
                </span>
              )}
            </button>
          </div>
        )}
      </div>

      {/* Optional GitHub / Public Portfolio Verification */}
      <div className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/60 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="portfolio-url-input"
            className="text-[11px] font-bold text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5"
          >
            <Globe className="w-3.5 h-3.5 text-violet-700 dark:text-violet-400" />
            <span>GitHub or Portfolio URL (Optional)</span>
          </label>
          <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
            Zero penalty if omitted
          </span>
        </div>
        <div className="flex items-center gap-2">
          <input
            id="portfolio-url-input"
            type="url"
            value={portfolioUrl}
            onChange={(e) => {
              setPortfolioUrl(e.target.value);
              if (portfolioVerification) setPortfolioVerification(null);
            }}
            placeholder="https://github.com/username or https://your-portfolio.dev"
            className="flex-1 px-3 py-2 rounded-lg bg-white dark:bg-[#09090b] border border-zinc-300 dark:border-zinc-700 text-xs text-zinc-900 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:border-violet-600"
          />
          <button
            type="button"
            onClick={() => onVerifyPortfolioLink()}
            disabled={isVerifyingPortfolio || !portfolioUrl.trim()}
            className="px-3 py-2 rounded-lg bg-violet-500/15 hover:bg-violet-500/25 border border-violet-500/35 text-violet-800 dark:text-violet-300 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45"
          >
            {isVerifyingPortfolio ? "Checking..." : "Verify"}
          </button>
        </div>
        {portfolioVerification && portfolioVerification.status !== "missing_excluded" && (
          <div
            className={`text-[11px] px-2.5 py-1.5 rounded-lg border ${
              portfolioVerification.status === "verified"
                ? "bg-violet-500/10 border-violet-500/30 text-violet-900 dark:text-violet-200"
                : "bg-zinc-100 dark:bg-zinc-800 border-zinc-300 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300"
            }`}
          >
            {portfolioVerification.summary}
          </div>
        )}
      </div>

      {/* Real-Time Credibility Score Display inside the LinkedIn Connection Section */}
      {clampedTrustScore !== null && (
        <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-900/95 border border-violet-500/30 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-300">
              <ShieldCheck className="w-4 h-4 text-violet-700 dark:text-violet-400 shrink-0" />
              <span className="font-semibold text-zinc-950 dark:text-white">Credibility Score</span>
              <span aria-hidden="true">·</span>
              <span className="text-violet-700 dark:text-violet-300 font-medium">
                {linkedInTrustReport?.credibilityTier ||
                  (clampedTrustScore >= 85
                    ? "Verified High Credibility"
                    : clampedTrustScore >= 70
                      ? "Strong Profile Credibility"
                      : "Moderate Credibility")}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-base font-mono font-bold tabular-nums text-violet-700 dark:text-violet-400">
                {clampedTrustScore}%
              </span>
              <button
                type="button"
                onClick={onOpenLinkedInVerificationModal}
                className="text-[11px] font-semibold text-zinc-600 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white underline underline-offset-2 cursor-pointer whitespace-nowrap"
              >
                Full Audit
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
              className="h-full bg-violet-600 rounded-full transition-all duration-500"
              style={{ width: `${clampedTrustScore}%` }}
            />
          </div>
          {linkedInTrustReport?.trustFactors && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 pt-0.5">
              {linkedInTrustReport.trustFactors.map((tf: any, idx: number) => (
                <div
                  key={`landing-tf-${tf.name}-${idx}`}
                  className="flex items-center justify-between text-[10px] text-zinc-600 dark:text-zinc-400 bg-white dark:bg-zinc-950/60 px-2 py-1 rounded border border-zinc-200 dark:border-zinc-800"
                >
                  <span className="truncate pr-1">{tf.name.split(" ")[0]}</span>
                  <span className="font-mono font-semibold tabular-nums text-zinc-900 dark:text-zinc-200">
                    {tf.score}%
                  </span>
                </div>
              ))}
            </div>
          )}
          {linkedInTrustReport?.verificationSummary && (
            <p className="text-[11px] text-zinc-600 dark:text-zinc-400 leading-relaxed">
              {linkedInTrustReport.verificationSummary}
            </p>
          )}
        </div>
      )}
    </div>
  );
};

interface LandingHowItWorksSectionProps {
  onTryDemo: () => void;
}

export const LandingHowItWorksSection: React.FC<LandingHowItWorksSectionProps> = ({
  onTryDemo,
}) => {
  const safePartnerHref = toSafeExternalHref(PARTNER_INTERVIEW_COACH_URL);

  return (
    <div className="mt-32 pt-16 border-t border-zinc-200 dark:border-white/10">
      <div className="text-center mb-16">
        <h3 className="text-2xl font-black font-display text-zinc-900 dark:text-white mb-4">
          How It Works
        </h3>
        <p className="text-zinc-600 dark:text-zinc-400 text-sm max-w-2xl mx-auto">
          Our AI engine reverse-engineers the Applicant Tracking Systems used by top Fortune 500 companies to give you a competitive edge.
        </p>
      </div>

      <div className="grid md:grid-cols-3 gap-8 relative">
        <div className="absolute top-1/2 left-0 w-full h-px bg-gradient-to-r from-transparent via-purple-600/20 to-transparent -z-10 hidden md:block"></div>

        <div className="flex flex-col items-center text-center p-6 bg-white dark:bg-[#111116] border border-zinc-200 dark:border-zinc-800 shadow-sm dark:shadow-none rounded-2xl relative z-10">
          <div className="w-12 h-12 rounded-full bg-purple-700/10 border border-purple-700/25 flex items-center justify-center mb-6 text-purple-800 dark:text-purple-400 font-black">
            1
          </div>
          <h4 className="text-zinc-950 dark:text-white font-bold mb-3 uppercase tracking-wider text-sm">
            Upload & Parse
          </h4>
          <p className="text-zinc-600 dark:text-zinc-400 text-xs leading-relaxed">
            Drop in your resume and an optional job description. Our engine parses your formatting just like Workday or Greenhouse.
          </p>
        </div>

        <div className="flex flex-col items-center text-center p-6 bg-white dark:bg-[#111116] border border-zinc-200 dark:border-zinc-800 shadow-sm dark:shadow-none rounded-2xl relative z-10">
          <div className="w-12 h-12 rounded-full bg-purple-700/10 border border-purple-700/25 flex items-center justify-center mb-6 text-purple-800 dark:text-purple-400 font-black">
            2
          </div>
          <h4 className="text-zinc-950 dark:text-white font-bold mb-3 uppercase tracking-wider text-sm">
            Deep AI Analysis
          </h4>
          <p className="text-zinc-600 dark:text-zinc-400 text-xs leading-relaxed">
            We scan for keyword density, structural integrity, and skill gaps using the latest Gemini models.
          </p>
        </div>

        <div className="flex flex-col items-center text-center p-6 bg-white dark:bg-[#111116] border border-zinc-200 dark:border-zinc-800 shadow-sm dark:shadow-none rounded-2xl relative z-10">
          <div className="w-12 h-12 rounded-full bg-purple-700/10 border border-purple-700/25 flex items-center justify-center mb-6 text-purple-800 dark:text-purple-400 font-black">
            3
          </div>
          <h4 className="text-zinc-950 dark:text-white font-bold mb-3 uppercase tracking-wider text-sm">
            Actionable Report
          </h4>
          <p className="text-zinc-600 dark:text-zinc-400 text-xs leading-relaxed">
            Get a visual dashboard with your ATS score, missing keywords, and ready-to-copy bullet point improvements.
          </p>
        </div>
      </div>

      <div className="mt-24 text-center">
        <p className="text-[10px] font-black tracking-[0.2em] text-zinc-500 uppercase mb-8">
          Built to beat top ATS platforms
        </p>
        <div className="flex flex-wrap justify-center items-center gap-8 md:gap-16 opacity-40 grayscale">
          <div className="text-lg font-black tracking-widest fill-current">WORKDAY</div>
          <div className="text-lg font-black tracking-widest fill-current">GREENHOUSE</div>
          <div className="text-lg font-black tracking-widest fill-current">LEVER</div>
          <div className="text-lg font-black tracking-widest fill-current">TALEOS</div>
        </div>
      </div>

      {/* Video Demo & Recruiter Appeal Section */}
      <div className="mt-32 border border-zinc-200 dark:border-zinc-800 rounded-3xl overflow-hidden relative bg-white dark:bg-[#111116]">
        <div className="p-8 md:p-16 text-center relative z-10">
          {safePartnerHref && (
            <a
              href={safePartnerHref}
              target="_blank"
              rel="noopener noreferrer"
              className="block max-w-4xl mx-auto mb-16 mt-8 relative group cursor-pointer"
            >
              <div className="relative bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 group-hover:border-violet-500/50 p-8 rounded-3xl overflow-hidden flex flex-col md:flex-row items-center justify-between gap-8 transition-all duration-300 shadow-sm">
                <div className="flex-1 text-left relative z-10">
                  <h4 className="text-xl md:text-3xl font-black text-zinc-950 dark:text-white uppercase tracking-tighter mb-2 flex items-center gap-3">
                    AI Interview Coach{" "}
                    <span className="bg-violet-500/15 text-violet-700 dark:text-violet-300 text-[10px] uppercase tracking-widest px-3 py-1 rounded-md border border-violet-500/30">
                      Partner
                    </span>
                  </h4>
                  <p className="text-zinc-600 dark:text-zinc-400 text-sm font-medium leading-relaxed max-w-xl">
                    Tested well against the ATS? Now master the human interview. Engage with our immersive voice-based AI recruiter to practice your answers in a real-world simulation before the big day.
                  </p>
                </div>
                <div className="relative z-10">
                  <span className="btn-primary py-4 px-8 text-sm uppercase flex items-center justify-center gap-3 whitespace-nowrap transition-all">
                    <Zap className="h-5 w-5" /> Start Practice Interview
                  </span>
                </div>
              </div>
            </a>
          )}

          <button
            type="button"
            onClick={() => {
              window.scrollTo({ top: 0, behavior: "smooth" });
              onTryDemo();
            }}
            className="btn-primary py-4 px-12 text-sm uppercase flex items-center justify-center gap-3 mx-auto cursor-pointer"
          >
            <Zap className="h-5 w-5" /> Try Live Demo Now
          </button>
          <p className="text-[10px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-widest mt-6">
            Private Stateless Processing • Executive ATS Intelligence
          </p>
        </div>
      </div>
    </div>
  );
};
