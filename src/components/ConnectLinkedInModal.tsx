import { useEffect } from "react";
import {
  X,
  Link2,
  CheckCircle2,
  AlertCircle,
  Globe,
  RefreshCw,
  Key,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { toSafeExternalHref } from "../utils/safeUrl";
import {
  extractLinkedInHandle,
  GRANULAR_STEPS,
  isValidLinkedInProfileUrl,
  normalizeLinkedInUrl,
  type GranularStep,
  type GranularStepKey,
} from "../utils/linkedinConnectHelpers";
import { useConnectLinkedInFlow } from "../hooks/useConnectLinkedInFlow";
import {
  LinkedInConnectedBanner,
  LinkedInImportProgressCard,
  LinkedInModalActionFooter,
  LinkedInTrustScorePanel,
} from "./ConnectLinkedInSections";

export { GRANULAR_STEPS };
export type { GranularStep, GranularStepKey };

interface ConnectLinkedInModalProps {
  isOpen: boolean;
  onClose: () => void;
  linkedinUrl: string;
  linkedinData?: string;
  resumeContext?: string;
  resumeData?: any;
  initialTrustScore?: number | null;
  onSave: (url: string, data?: string, trustScore?: number) => void;
  onDisconnect: () => void;
  onOpenWalkthrough?: () => void;
  onVerificationComplete?: (score: number, report?: any) => void;
}

export function ConnectLinkedInModal({
  isOpen,
  onClose,
  linkedinUrl,
  linkedinData = "",
  resumeContext = "",
  resumeData = null,
  initialTrustScore = null,
  onSave,
  onDisconnect,
  onOpenWalkthrough,
  onVerificationComplete,
}: ConnectLinkedInModalProps) {
  const flow = useConnectLinkedInFlow({
    isOpen,
    linkedinUrl,
    linkedinData,
    resumeContext,
    resumeData,
    initialTrustScore,
    onClose,
    onSave,
    onDisconnect,
    onOpenWalkthrough,
    onVerificationComplete,
  });

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isCurrentlyConnected = Boolean(linkedinUrl && linkedinUrl.trim());
  const normalizedInputUrl = flow.url ? normalizeLinkedInUrl(flow.url) : "";
  const currentHandle =
    normalizedInputUrl && isValidLinkedInProfileUrl(normalizedInputUrl)
      ? extractLinkedInHandle(normalizedInputUrl)
      : flow.url
      ? extractLinkedInHandle(normalizedInputUrl)
      : "";
  const safeConnectedHref = toSafeExternalHref(linkedinUrl);

  return (
    <div
      key="connect-linkedin-backdrop"
      className="fixed inset-0 z-[120] flex items-center justify-center p-4 sm:p-6 bg-black/75 backdrop-blur-md"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="connect-linkedin-modal-title"
        className="relative max-w-lg w-full bg-white dark:bg-[#111116] rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-2xl overflow-hidden p-6 sm:p-7 max-h-[90vh] overflow-y-auto text-zinc-950 dark:text-zinc-100"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-6 right-6 p-2 text-zinc-500 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white rounded-xl bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors z-10 cursor-pointer"
          aria-label="Close modal"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Modal Header */}
        <div className="flex items-start gap-4 mb-6">
          <div className="w-11 h-11 rounded-xl bg-violet-100 dark:bg-violet-950/60 border border-violet-200 dark:border-violet-800/60 flex items-center justify-center text-violet-700 dark:text-violet-300 shrink-0">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.46 8.76a1.62 1.62 0 1 0 0-3.24 1.62 1.62 0 0 0 0 3.24m1.4 9.74v-8.37H5.06v8.37h2.8z" />
            </svg>
          </div>
          <div className="pr-8">
            <div className="flex flex-wrap items-center gap-2">
              <h3
                id="connect-linkedin-modal-title"
                className="text-lg font-bold text-zinc-950 dark:text-white tracking-tight"
              >
                Connect LinkedIn
              </h3>
              <span className="text-xs font-medium text-violet-700 dark:text-violet-300">
                · Profile Sync Engine
              </span>
            </div>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1">
              Retrieve and cross-reference your LinkedIn profile for cross-vector ATS scoring and credibility alignment.
            </p>
          </div>
        </div>

        {isCurrentlyConnected && (
          <LinkedInConnectedBanner
            linkedinUrl={linkedinUrl}
            safeConnectedHref={safeConnectedHref}
          />
        )}

        {/* Form Content */}
        <div className="space-y-4">
          <div>
            <div className="flex justify-between items-center mb-2">
              <label
                htmlFor="connect-linkedin-url-input"
                className="text-xs font-bold text-zinc-800 dark:text-zinc-200 flex items-center gap-1.5"
              >
                <Link2 className="w-3.5 h-3.5 text-violet-700 dark:text-violet-400" />
                LinkedIn Profile URL or Handle
              </label>
              <button
                type="button"
                onClick={flow.handleApplyDemo}
                className="text-xs font-semibold text-violet-700 dark:text-violet-300 hover:underline cursor-pointer"
              >
                Use Demo Profile
              </button>
            </div>

            <div className="flex gap-2">
              <div className="relative flex-1">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-zinc-400">
                  <Globe className="w-4 h-4" />
                </div>
                <input
                  id="connect-linkedin-url-input"
                  type="text"
                  value={flow.url}
                  onChange={(e) => {
                    flow.setUrl(e.target.value);
                    flow.setError(null);
                  }}
                  placeholder="https://www.linkedin.com/in/your-username"
                  className="w-full pl-9 pr-3 py-2.5 bg-zinc-50 dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-700 rounded-xl text-xs text-zinc-950 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:border-violet-600 transition-colors font-mono"
                />
              </div>

              <button
                type="button"
                onClick={flow.handleRetrieveProfile}
                disabled={flow.isRetrieving || !flow.url.trim()}
                className="px-3.5 py-2.5 bg-zinc-950 dark:bg-zinc-800 hover:bg-zinc-800 dark:hover:bg-zinc-700 text-white rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed shrink-0 cursor-pointer"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${flow.isRetrieving ? "animate-spin" : ""}`}
                />
                <span>{flow.isRetrieving ? "Retrieving..." : "Retrieve Data"}</span>
              </button>
            </div>

            {currentHandle && (
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1.5 flex items-center gap-1.5">
                <span className="text-violet-700 dark:text-violet-300 font-semibold">
                  Detected Handle:
                </span>
                <span className="font-mono bg-zinc-100 dark:bg-zinc-900 px-2 py-0.5 rounded text-zinc-900 dark:text-white">
                  in/{currentHandle}
                </span>
              </p>
            )}
          </div>

          {(flow.isRetrieving || flow.importStep !== "idle") && (
            <LinkedInImportProgressCard
              importStep={flow.importStep}
              importProgress={flow.importProgress}
              completedSteps={flow.completedSteps}
            />
          )}

          {/* Optional OAuth Token Collapsible Section */}
          <div className="border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-[#09090b] p-3">
            <button
              type="button"
              aria-expanded={flow.showAuthOptions}
              onClick={() => flow.setShowAuthOptions(!flow.showAuthOptions)}
              className="w-full flex items-center justify-between text-left text-xs text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white transition-colors font-semibold cursor-pointer"
            >
              <span className="flex items-center gap-1.5">
                <Key className="w-3.5 h-3.5 text-violet-700 dark:text-violet-400" />
                Advanced: Official LinkedIn OAuth Token (Optional)
              </span>
              {flow.showAuthOptions ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </button>

            {flow.showAuthOptions && (
              <div className="mt-3 pt-3 border-t border-zinc-200 dark:border-zinc-800 space-y-2">
                <label
                  htmlFor="connect-linkedin-oauth-token"
                  className="block text-[11px] text-zinc-600 dark:text-zinc-400 leading-normal"
                >
                  If you hold a LinkedIn Developer Bearer token, enter it below for OpenID verification.
                </label>
                <input
                  id="connect-linkedin-oauth-token"
                  type="password"
                  value={flow.accessToken}
                  onChange={(e) => flow.setAccessToken(e.target.value)}
                  placeholder="AQV..."
                  className="w-full p-2.5 bg-white dark:bg-[#111116] border border-zinc-200 dark:border-zinc-700 rounded-lg text-xs text-zinc-950 dark:text-white placeholder:text-zinc-400 font-mono focus:outline-none focus:border-violet-600"
                />
              </div>
            )}
          </div>

          {/* Profile Summary Context */}
          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label
                htmlFor="connect-linkedin-profile-data"
                className="text-xs font-bold text-zinc-800 dark:text-zinc-200 flex items-center gap-1.5"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-violet-700 dark:text-violet-400" />
                Synchronized Profile Data & Headline
              </label>
              <span className="text-[11px] text-zinc-500 dark:text-zinc-400 font-medium">
                Cross-Vector ATS Feed
              </span>
            </div>
            <textarea
              id="connect-linkedin-profile-data"
              value={flow.profileText}
              onChange={(e) => flow.setProfileText(e.target.value)}
              placeholder="Click 'Retrieve Data' above or paste your LinkedIn headline, about section, or top skills..."
              rows={4}
              className="w-full p-3 bg-zinc-50 dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-700 rounded-xl text-xs text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:border-violet-600 transition-colors resize-none leading-relaxed font-mono"
            />
          </div>

          <LinkedInTrustScorePanel
            credibilityScore={flow.credibilityScore}
            trustReport={flow.trustReport}
            isVerifyingTrust={flow.isVerifyingTrust}
            onVerifyTrustScore={flow.handleVerifyTrustScore}
            onTakeTour={onOpenWalkthrough ? flow.handleTakeTour : undefined}
          />

          {flow.retrievalStatus && !flow.error && (
            <div
              role="status"
              aria-live="polite"
              className="p-3 bg-violet-50 dark:bg-violet-950/30 border border-violet-200 dark:border-violet-800/50 rounded-xl flex items-center gap-2 text-violet-800 dark:text-violet-300 text-xs"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{flow.retrievalStatus}</span>
            </div>
          )}

          {flow.error && (
            <div
              role="alert"
              aria-live="assertive"
              className="p-3 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/50 rounded-xl flex items-center gap-2 text-rose-700 dark:text-rose-400 text-xs"
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{flow.error}</span>
            </div>
          )}

          {flow.successNotice && (
            <div
              role="status"
              aria-live="polite"
              className="p-3 bg-violet-50 dark:bg-violet-950/30 border border-violet-200 dark:border-violet-800/50 rounded-xl flex items-center gap-2 text-violet-800 dark:text-violet-300 text-xs"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>LinkedIn profile linked and synchronized!</span>
            </div>
          )}

          <LinkedInModalActionFooter
            isCurrentlyConnected={isCurrentlyConnected}
            onDisconnect={flow.handleDisconnect}
            onClose={onClose}
            onSave={flow.handleSave}
          />
        </div>
      </div>
    </div>
  );
}
