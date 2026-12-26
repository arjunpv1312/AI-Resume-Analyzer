import { useState, useEffect, useRef } from "react";
import {
  apiFetchWithTimeout,
  ApiRequestError,
  extractApiErrorMessage,
  parseApiErrorResponse,
} from "../utils/apiError";
import {
  DEMO_LINKEDIN_PROFILE_TEXT,
  DEMO_LINKEDIN_URL,
  isValidLinkedInProfileUrl,
  normalizeLinkedInUrl,
  type GranularStepKey,
} from "../utils/linkedinConnectHelpers";

interface UseConnectLinkedInFlowOptions {
  isOpen: boolean;
  linkedinUrl: string;
  linkedinData: string;
  resumeContext: string;
  resumeData: any;
  initialTrustScore: number | null;
  onClose: () => void;
  onSave: (url: string, data?: string, trustScore?: number) => void;
  onDisconnect: () => void;
  onOpenWalkthrough?: () => void;
  onVerificationComplete?: (score: number, report?: any) => void;
}

export function useConnectLinkedInFlow({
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
}: UseConnectLinkedInFlowOptions) {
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
  const tourTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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
      if (tourTimerRef.current !== null) {
        clearTimeout(tourTimerRef.current);
        tourTimerRef.current = null;
      }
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
    if (tourTimerRef.current !== null) {
      clearTimeout(tourTimerRef.current);
    }
    tourTimerRef.current = setTimeout(() => {
      tourTimerRef.current = null;
      if (isMountedRef.current) onOpenWalkthrough();
    }, 300);
  };

  const handleDisconnect = () => {
    clearScheduledTimers();
    setUrl("");
    setProfileText("");
    onDisconnect();
    onClose();
  };

  return {
    url,
    setUrl,
    profileText,
    setProfileText,
    accessToken,
    setAccessToken,
    showAuthOptions,
    setShowAuthOptions,
    isRetrieving,
    isVerifyingTrust,
    trustReport,
    credibilityScore,
    retrievalStatus,
    error,
    setError,
    successNotice,
    importStep,
    importProgress,
    completedSteps,
    handleApplyDemo,
    handleRetrieveProfile,
    handleVerifyTrustScore,
    handleSave,
    handleTakeTour,
    handleDisconnect,
  };
}
