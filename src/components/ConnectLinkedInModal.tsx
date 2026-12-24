import { useState, useEffect, useRef } from "react";
import {
  X,
  Link2,
  Unlink,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Globe,
  UserCheck,
  RefreshCw,
  Key,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { toSafeExternalHref } from "../utils/safeUrl";
import {
  apiFetchWithTimeout,
  ApiRequestError,
  extractApiErrorMessage,
  parseApiErrorResponse,
} from "../utils/apiError";
import {
  DEMO_LINKEDIN_PROFILE_TEXT,
  DEMO_LINKEDIN_URL,
  extractLinkedInHandle,
  GRANULAR_STEPS,
  isValidLinkedInProfileUrl,
  normalizeLinkedInUrl,
  type GranularStep,
  type GranularStepKey,
} from "../utils/linkedinConnectHelpers";
import {
  LinkedInImportProgressCard,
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
  const [url, setUrl] = useState(linkedinUrl || "");
  const [profileText, setProfileText] = useState(linkedinData || "");
  const [accessToken, setAccessToken] = useState("");
  const [showAuthOptions, setShowAuthOptions] = useState(false);
  const [isRetrieving, setIsRetrieving] = useState(false);
  const [isVerifyingTrust, setIsVerifyingTrust] = useState(false);
  const [trustReport, setTrustReport] = useState<any | null>(null);
  const [credibilityScore, setCredibilityScore] = useState<number | null>(
    initialTrustScore
  );
  const [retrievalStatus, setRetrievalStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successNotice, setSuccessNotice] = useState(false);

  const [importStep, setImportStep] = useState<
    GranularStepKey | "complete" | "idle"
  >("idle");
  const [importProgress, setImportProgress] = useState(0);
  const [completedSteps, setCompletedSteps] = useState<GranularStepKey[]>([]);

  const isMountedRef = useRef(true);
  const timersRef = useRef<Array<ReturnType<typeof setTimeout>>>([]);

  const clearScheduledTimers = () => {
    for (const timer of timersRef.current) {
      clearTimeout(timer);
    }
    timersRef.current = [];
  };

  const scheduleTimer = (fn: () => void, ms: number) => {
    const timer = setTimeout(() => {
      if (isMountedRef.current) fn();
    }, ms);
    timersRef.current.push(timer);
    return timer;
  };

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      clearScheduledTimers();
    };
  }, []);

  useEffect(() => {
    clearScheduledTimers();
    setUrl(linkedinUrl || "");
    setProfileText(linkedinData || "");
    setAccessToken("");
    setShowAuthOptions(false);
    setIsRetrieving(false);
    setIsVerifyingTrust(false);
    setCredibilityScore(initialTrustScore);
    setRetrievalStatus(null);
    setError(null);
    setSuccessNotice(false);
    setImportStep("idle");
    setImportProgress(0);
    setCompletedSteps([]);
  }, [linkedinUrl, linkedinData, initialTrustScore, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleApplyDemo = () => {
    clearScheduledTimers();
    setUrl(DEMO_LINKEDIN_URL);
    setError(null);
    setIsRetrieving(true);
    setImportStep("fetching");
    setImportProgress(28);
    setCompletedSteps([]);
    setRetrievalStatus("Step 1 of 3: Fetching profile data...");

    scheduleTimer(() => {
      setImportStep("syncing");
      setImportProgress(62);
      setCompletedSteps(["fetching"]);
      setRetrievalStatus("Step 2 of 3: Syncing metrics & skills...");
    }, 350);

    scheduleTimer(() => {
      setImportStep("validating");
      setImportProgress(88);
      setCompletedSteps(["fetching", "syncing"]);
      setRetrievalStatus("Step 3 of 3: Validating experience & tenure...");
    }, 700);

    scheduleTimer(() => {
      setProfileText(DEMO_LINKEDIN_PROFILE_TEXT);
      setImportStep("complete");
      setImportProgress(100);
      setCompletedSteps(["fetching", "syncing", "validating"]);
      setIsRetrieving(false);
      setRetrievalStatus(
        "Demo profile imported: All profile data, metrics, and experience validated."
      );
    }, 1100);
  };

  const handleRetrieveProfile = async () => {
    const trimmed = url.trim();
    if (!trimmed) {
      setError(
        "Please enter a LinkedIn profile URL or handle before retrieving data."
      );
      return;
    }

    const normalized = normalizeLinkedInUrl(trimmed);
    if (!isValidLinkedInProfileUrl(normalized)) {
      setError(
        "Please provide a valid LinkedIn URL (e.g. linkedin.com/in/username)."
      );
      return;
    }

    clearScheduledTimers();
    setIsRetrieving(true);
    setError(null);
    setImportStep("fetching");
    setImportProgress(25);
    setCompletedSteps([]);
    setRetrievalStatus("Step 1 of 3: Fetching profile data...");

    const t1 = scheduleTimer(() => {
      setImportStep("syncing");
      setImportProgress(60);
      setCompletedSteps(["fetching"]);
      setRetrievalStatus("Step 2 of 3: Syncing metrics & skill endorsements...");
    }, 550);

    const t2 = scheduleTimer(() => {
      setImportStep("validating");
      setImportProgress(85);
      setCompletedSteps(["fetching", "syncing"]);
      setRetrievalStatus(
        "Step 3 of 3: Validating experience & timeline consistency..."
      );
    }, 1200);

    try {
      const response = await apiFetchWithTimeout("/api/linkedin/retrieve", {
        method: "POST",
        timeoutMs: 30_000,
        headers: {
          "Content-Type": "application/json",
          ...(accessToken.trim()
            ? { Authorization: `Bearer ${accessToken.trim()}` }
            : {}),
        },
        body: JSON.stringify({
          url: normalized,
          accessToken: accessToken.trim() || undefined,
          resumeContext: resumeContext || undefined,
        }),
      });

      clearTimeout(t1);
      clearTimeout(t2);
      if (!isMountedRef.current) return;

      if (!response.ok) {
        const parsedError = await parseApiErrorResponse(
          response,
          "Failed to retrieve profile data from LinkedIn."
        );
        setImportStep("idle");
        if (response.status === 401 || parsedError.isAuthError) {
          if (parsedError.requiresAuth) {
            setError(
              `LinkedIn OAuth token is invalid or expired. Please check your token or continue with handle synchronization.${parsedError.requestId ? ` (Ref: ${parsedError.requestId.slice(0, 12)})` : ""}`
            );
          } else {
            setError(parsedError.userMessage);
          }
          return;
        }
        throw new ApiRequestError(parsedError);
      }

      const data = await response.json();
      if (!isMountedRef.current) return;

      if (data.success && data.formattedData) {
        setImportStep("complete");
        setImportProgress(100);
        setCompletedSteps(["fetching", "syncing", "validating"]);
        setProfileText(data.formattedData);
        setRetrievalStatus(
          data.source === "oauth_authenticated"
            ? "Profile verified & retrieved via LinkedIn OAuth API."
            : "Profile data retrieved and synthesized for ATS alignment."
        );
      }
    } catch (err: any) {
      clearTimeout(t1);
      clearTimeout(t2);
      if (!isMountedRef.current) return;
      setImportStep("idle");
      console.error("Profile retrieval error:", err);
      setError(
        extractApiErrorMessage(
          err,
          "Could not retrieve LinkedIn profile data. You can manually enter your headline below."
        )
      );
    } finally {
      if (isMountedRef.current) setIsRetrieving(false);
    }
  };

  const handleVerifyTrustScore = async () => {
    const trimmed = url.trim();
    const normalized = trimmed ? normalizeLinkedInUrl(trimmed) : "";
    if (normalized && !isValidLinkedInProfileUrl(normalized)) {
      setError(
        "Please provide a valid LinkedIn profile URL (e.g. linkedin.com/in/your-name)."
      );
      return;
    }

    setIsVerifyingTrust(true);
    setError(null);
    setRetrievalStatus("Performing verification against resume content...");

    try {
      const response = await apiFetchWithTimeout("/api/linkedin/verify-trust", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        timeoutMs: 15_000,
        body: JSON.stringify({
          linkedinUrl: normalized,
          linkedinData: profileText.trim(),
          resumeText: resumeContext,
          resumeData: resumeData,
        }),
      });
      if (!response.ok) {
        const parsedError = await parseApiErrorResponse(
          response,
          "Failed to compute LinkedIn Trust Score."
        );
        throw new ApiRequestError(parsedError);
      }
      const data = await response.json();
      if (!isMountedRef.current) return;

      setCredibilityScore(data.credibilityScore);
      setTrustReport(data);
      if (!profileText.trim() && data.synchronizedProfileData) {
        setProfileText(data.synchronizedProfileData);
      }
      if (!url.trim() && data.normalizedUrl) {
        setUrl(data.normalizedUrl);
      }
      setRetrievalStatus(
        `Verification complete: ${data.credibilityScore}% Credibility Score (${data.credibilityTier})`
      );
      if (onVerificationComplete && typeof data.credibilityScore === "number") {
        onVerificationComplete(data.credibilityScore, data);
      }
    } catch (err: any) {
      if (!isMountedRef.current) return;
      console.error("Trust score verification error:", err);
      setError(extractApiErrorMessage(err, "Could not verify LinkedIn Trust Score."));
    } finally {
      if (isMountedRef.current) setIsVerifyingTrust(false);
    }
  };

  const handleSave = () => {
    const trimmed = url.trim();
    if (!trimmed) {
      setError("Please enter a LinkedIn profile URL or handle.");
      return;
    }

    const normalized = normalizeLinkedInUrl(trimmed);
    if (!isValidLinkedInProfileUrl(normalized)) {
      setError(
        "Please provide a valid LinkedIn profile URL (e.g. linkedin.com/in/your-name)."
      );
      return;
    }

    setError(null);
    onSave(normalized, profileText.trim(), credibilityScore ?? undefined);
    setSuccessNotice(true);
    scheduleTimer(() => {
      onClose();
      if (typeof credibilityScore === "number") {
        try {
          const hasSeen = localStorage.getItem(
            "has_seen_trust_score_walkthrough"
          );
          if (!hasSeen) {
            onOpenWalkthrough?.();
          }
        } catch {
          // ignore
        }
      }
    }, 350);
  };

  const handleTakeTour = () => {
    if (!onOpenWalkthrough) return;
    const normalized = normalizeLinkedInUrl(url.trim());
    if (normalized && isValidLinkedInProfileUrl(normalized)) {
      onSave(normalized, profileText.trim(), credibilityScore ?? undefined);
    }
    onClose();
    setTimeout(() => {
      onOpenWalkthrough();
    }, 300);
  };

  const handleDisconnect = () => {
    clearScheduledTimers();
    setUrl("");
    setProfileText("");
    onDisconnect();
    onClose();
  };

  const isCurrentlyConnected = Boolean(linkedinUrl && linkedinUrl.trim());
  const currentHandle = url ? extractLinkedInHandle(normalizeLinkedInUrl(url)) : "";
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

        {/* Connection Status Banner */}
        {isCurrentlyConnected && (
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
                onClick={handleApplyDemo}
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
                  value={url}
                  onChange={(e) => {
                    setUrl(e.target.value);
                    setError(null);
                  }}
                  placeholder="https://www.linkedin.com/in/your-username"
                  className="w-full pl-9 pr-3 py-2.5 bg-zinc-50 dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-700 rounded-xl text-xs text-zinc-950 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:border-violet-600 transition-colors font-mono"
                />
              </div>

              <button
                type="button"
                onClick={handleRetrieveProfile}
                disabled={isRetrieving || !url.trim()}
                className="px-3.5 py-2.5 bg-zinc-950 dark:bg-zinc-800 hover:bg-zinc-800 dark:hover:bg-zinc-700 text-white rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed shrink-0 cursor-pointer"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${isRetrieving ? "animate-spin" : ""}`}
                />
                <span>{isRetrieving ? "Retrieving..." : "Retrieve Data"}</span>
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

          {(isRetrieving || importStep !== "idle") && (
            <LinkedInImportProgressCard
              importStep={importStep}
              importProgress={importProgress}
              completedSteps={completedSteps}
            />
          )}

          {/* Optional OAuth Token Collapsible Section */}
          <div className="border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-[#09090b] p-3">
            <button
              type="button"
              aria-expanded={showAuthOptions}
              onClick={() => setShowAuthOptions(!showAuthOptions)}
              className="w-full flex items-center justify-between text-left text-xs text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white transition-colors font-semibold cursor-pointer"
            >
              <span className="flex items-center gap-1.5">
                <Key className="w-3.5 h-3.5 text-violet-700 dark:text-violet-400" />
                Advanced: Official LinkedIn OAuth Token (Optional)
              </span>
              {showAuthOptions ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </button>

            {showAuthOptions && (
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
                  value={accessToken}
                  onChange={(e) => setAccessToken(e.target.value)}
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
              value={profileText}
              onChange={(e) => setProfileText(e.target.value)}
              placeholder="Click 'Retrieve Data' above or paste your LinkedIn headline, about section, or top skills..."
              rows={4}
              className="w-full p-3 bg-zinc-50 dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-700 rounded-xl text-xs text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:border-violet-600 transition-colors resize-none leading-relaxed font-mono"
            />
          </div>

          <LinkedInTrustScorePanel
            credibilityScore={credibilityScore}
            trustReport={trustReport}
            isVerifyingTrust={isVerifyingTrust}
            onVerifyTrustScore={handleVerifyTrustScore}
            onTakeTour={onOpenWalkthrough ? handleTakeTour : undefined}
          />

          {retrievalStatus && !error && (
            <div
              role="status"
              aria-live="polite"
              className="p-3 bg-violet-50 dark:bg-violet-950/30 border border-violet-200 dark:border-violet-800/50 rounded-xl flex items-center gap-2 text-violet-800 dark:text-violet-300 text-xs"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{retrievalStatus}</span>
            </div>
          )}

          {error && (
            <div
              role="alert"
              aria-live="assertive"
              className="p-3 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/50 rounded-xl flex items-center gap-2 text-rose-700 dark:text-rose-400 text-xs"
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {successNotice && (
            <div
              role="status"
              aria-live="polite"
              className="p-3 bg-violet-50 dark:bg-violet-950/30 border border-violet-200 dark:border-violet-800/50 rounded-xl flex items-center gap-2 text-violet-800 dark:text-violet-300 text-xs"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>LinkedIn profile linked and synchronized!</span>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex items-center gap-3 pt-4 border-t border-zinc-200 dark:border-zinc-800">
            {isCurrentlyConnected ? (
              <>
                <button
                  type="button"
                  onClick={handleDisconnect}
                  className="px-4 py-2.5 rounded-xl border border-rose-200 dark:border-rose-800/60 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-700 dark:text-rose-400 text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <Unlink className="w-4 h-4" /> Disconnect
                </button>
                <button
                  type="button"
                  onClick={handleSave}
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
                  onClick={handleSave}
                  className="flex-1 py-2.5 px-6 rounded-xl bg-gradient-to-r from-violet-700 to-purple-700 hover:from-violet-600 hover:to-purple-600 text-white font-bold text-xs tracking-wide transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4" /> Connect & Save
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
