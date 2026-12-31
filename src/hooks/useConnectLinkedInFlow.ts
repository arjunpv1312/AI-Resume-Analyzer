import { useState, useEffect, useRef } from "react";
import {
  DEMO_LINKEDIN_PROFILE_TEXT,
  DEMO_LINKEDIN_URL,
  isValidLinkedInProfileUrl,
  normalizeLinkedInUrl,
  type GranularStepKey,
} from "../utils/linkedinConnectHelpers";
import {
  requestLinkedInProfileRetrieval,
  requestLinkedInTrustVerification,
  validateLinkedInInputUrl,
} from "./connectLinkedInApi";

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
    const check = validateLinkedInInputUrl(url, {
      requiredMessage:
        "Please enter a LinkedIn profile URL or handle before retrieving data.",
      invalidMessage:
        "Please provide a valid LinkedIn URL (e.g. linkedin.com/in/username).",
    });
    if ("error" in check) {
      setError(check.error);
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

    const outcome = await requestLinkedInProfileRetrieval({
      normalizedUrl: check.normalized,
      accessToken,
      resumeContext,
    });

    clearTimeout(t1);
    clearTimeout(t2);
    if (!isMountedRef.current) return;

    if ("errorMessage" in outcome) {
      setImportStep("idle");
      setError(outcome.errorMessage);
    } else if (outcome.formattedData) {
      setImportStep("complete");
      setImportProgress(100);
      setCompletedSteps(["fetching", "syncing", "validating"]);
      setProfileText(outcome.formattedData);
      if (outcome.statusMessage) setRetrievalStatus(outcome.statusMessage);
    }
    setIsRetrieving(false);
  };

  const handleVerifyTrustScore = async () => {
    const check = validateLinkedInInputUrl(url, {
      invalidMessage:
        "Please provide a valid LinkedIn profile URL (e.g. linkedin.com/in/your-name).",
    });
    if ("error" in check) {
      setError(check.error);
      return;
    }

    setIsVerifyingTrust(true);
    setError(null);
    setRetrievalStatus("Performing verification against resume content...");

    const outcome = await requestLinkedInTrustVerification({
      normalizedUrl: check.normalized,
      profileText,
      resumeContext,
      resumeData,
    });
    if (!isMountedRef.current) return;

    if ("errorMessage" in outcome) {
      setError(outcome.errorMessage);
      setIsVerifyingTrust(false);
      return;
    }

    const data = outcome.data;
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
    if (onVerificationComplete && Number.isFinite(data.credibilityScore)) {
      onVerificationComplete(data.credibilityScore, data);
    }
    setIsVerifyingTrust(false);
  };

  const handleSave = () => {
    const check = validateLinkedInInputUrl(url, {
      requiredMessage: "Please enter a LinkedIn profile URL or handle.",
      invalidMessage:
        "Please provide a valid LinkedIn profile URL (e.g. linkedin.com/in/your-name).",
    });
    if ("error" in check) {
      setError(check.error);
      return;
    }

    setError(null);
    onSave(check.normalized, profileText.trim(), credibilityScore ?? undefined);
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
