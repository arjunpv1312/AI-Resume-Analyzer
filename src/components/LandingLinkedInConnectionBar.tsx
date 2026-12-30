import React from "react";
import { ShieldCheck, X } from "lucide-react";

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

export interface LandingLinkedInConnectionBarProps {
  linkedinUrl: string;
  clampedTrustScore: number | null;
  isVerifyingLinkedInTrust: boolean;
  onVerifyLinkedInTrust: (customUrl?: string, customData?: string) => void;
  onOpenConnectLinkedInModal: () => void;
  onDisconnectLinkedIn: () => void;
}

export const LandingLinkedInConnectionBar: React.FC<LandingLinkedInConnectionBarProps> = ({
  linkedinUrl,
  clampedTrustScore,
  isVerifyingLinkedInTrust,
  onVerifyLinkedInTrust,
  onOpenConnectLinkedInModal,
  onDisconnectLinkedIn,
}) => (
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
                onDisconnectLinkedIn();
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
);
