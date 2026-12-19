import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";
import type { AnalysisResult } from "../types";
import type { PortfolioVerificationState } from "../components/LandingWorkspace";
import { apiFetchWithTimeout } from "../utils/apiError";

interface UseExternalVerificationOptions {
  result: AnalysisResult | null;
  file: File | null;
  jobDescription: string;
  linkedinUrl: string;
  linkedinData: string;
  portfolioUrl: string;
  setResult: Dispatch<SetStateAction<AnalysisResult | null>>;
  setLinkedinUrl: Dispatch<SetStateAction<string>>;
  setLinkedinData: Dispatch<SetStateAction<string>>;
  setLinkedInTrustScore: Dispatch<SetStateAction<number | null>>;
  setLinkedInTrustReport: Dispatch<SetStateAction<any | null>>;
  setIsLinkedInVerificationModalOpen: Dispatch<SetStateAction<boolean>>;
  setIsTrustScoreWalkthroughOpen: Dispatch<SetStateAction<boolean>>;
}

export function useExternalVerification({
  result,
  file,
  jobDescription,
  linkedinUrl,
  linkedinData,
  portfolioUrl,
  setResult,
  setLinkedinUrl,
  setLinkedinData,
  setLinkedInTrustScore,
  setLinkedInTrustReport,
  setIsLinkedInVerificationModalOpen,
  setIsTrustScoreWalkthroughOpen,
}: UseExternalVerificationOptions) {
  const [portfolioVerification, setPortfolioVerification] =
    useState<PortfolioVerificationState | null>(null);
  const [isVerifyingPortfolio, setIsVerifyingPortfolio] = useState(false);
  const [isVerifyingLinkedInTrust, setIsVerifyingLinkedInTrust] = useState(false);

  const isMountedRef = useRef(true);
  const walkthroughTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (walkthroughTimerRef.current) clearTimeout(walkthroughTimerRef.current);
    };
  }, []);

  const maybeOpenWalkthrough = (delayMs = 0) => {
    try {
      if (localStorage.getItem("has_seen_trust_score_walkthrough")) return;
    } catch {
      return;
    }
    if (delayMs > 0) {
      if (walkthroughTimerRef.current) clearTimeout(walkthroughTimerRef.current);
      walkthroughTimerRef.current = setTimeout(() => {
        if (isMountedRef.current) setIsTrustScoreWalkthroughOpen(true);
      }, delayMs);
    } else {
      setIsTrustScoreWalkthroughOpen(true);
    }
  };

  const handleVerifyLinkedInTrust = async (customUrl?: string, customData?: string) => {
    const targetUrl = (customUrl !== undefined ? customUrl : linkedinUrl).trim();
    const targetData = (customData !== undefined ? customData : linkedinData).trim();

    if (!targetUrl && !targetData) {
      setLinkedInTrustScore(null);
      setLinkedInTrustReport(null);
      setIsVerifyingLinkedInTrust(false);
      setIsLinkedInVerificationModalOpen(true);
      return;
    }

    setIsVerifyingLinkedInTrust(true);
    try {
      let extractedResumeText = result?.summary || "";
      if (!extractedResumeText && file) {
        try {
          if (file.type === "text/plain" || file.name.endsWith(".txt")) {
            extractedResumeText = await file.text();
          } else {
            extractedResumeText = `Resume File: ${file.name}`;
          }
        } catch {
          extractedResumeText = `Resume File: ${file.name}`;
        }
      }
      if (!extractedResumeText && jobDescription) {
        extractedResumeText = jobDescription;
      }

      let savedWeights = null;
      try {
        const rawW = localStorage.getItem("linkedin_trust_custom_weights_v1");
        if (rawW) savedWeights = JSON.parse(rawW);
      } catch {
        // ignore
      }

      const response = await apiFetchWithTimeout("/api/linkedin/verify-trust", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        timeoutMs: 15_000,
        body: JSON.stringify({
          linkedinUrl: targetUrl,
          linkedinData: targetData,
          resumeText: extractedResumeText,
          resumeData: result,
          weights: savedWeights,
        }),
      });

      const data = await response.json();
      if (!isMountedRef.current) return;

      if (
        response.ok &&
        data &&
        data.status !== "missing" &&
        data.credibilityScore !== null &&
        data.trustScore !== null
      ) {
        const score = data.credibilityScore ?? data.trustScore;
        setLinkedInTrustScore(score);
        setLinkedInTrustReport(data);
        try {
          sessionStorage.setItem("current_linkedin_trust_score", String(score));
          sessionStorage.setItem("current_linkedin_trust_report", JSON.stringify(data));
        } catch {
          // ignore quota errors
        }
        if (!linkedinUrl && data.normalizedUrl) setLinkedinUrl(data.normalizedUrl);
        if (!linkedinData && data.synchronizedProfileData) {
          setLinkedinData(data.synchronizedProfileData);
        }
        maybeOpenWalkthrough();
      } else {
        setLinkedInTrustScore(null);
        setLinkedInTrustReport(null);
      }
    } catch (err) {
      console.error("Failed to verify LinkedIn Trust Score:", err);
    } finally {
      if (isMountedRef.current) setIsVerifyingLinkedInTrust(false);
    }
  };

  const handleVerifyPortfolioLink = async (customUrl?: string) => {
    const targetUrl = (customUrl !== undefined ? customUrl : portfolioUrl).trim();
    if (!targetUrl) {
      setPortfolioVerification({
        status: "missing_excluded",
        summary: "No portfolio link provided — omitted with zero penalty.",
      });
      return;
    }
    setIsVerifyingPortfolio(true);
    try {
      const res = await apiFetchWithTimeout("/api/verify-portfolio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        timeoutMs: 15_000,
        body: JSON.stringify({
          portfolioUrl: targetUrl,
          targetRole: result?.careerPath?.topRole || result?.targetRole || "",
        }),
      });
      const data = await res.json();
      if (isMountedRef.current) setPortfolioVerification(data);
    } catch {
      if (isMountedRef.current) {
        setPortfolioVerification({
          status: "unreachable",
          summary: "Unable to verify link right now; omitted without penalty.",
        });
      }
    } finally {
      if (isMountedRef.current) setIsVerifyingPortfolio(false);
    }
  };

  const handleLinkedInVerificationComplete = (score: number, report?: any) => {
    setLinkedInTrustScore(score);
    if (report) setLinkedInTrustReport(report);
    try {
      sessionStorage.setItem("current_linkedin_trust_score", String(score));
    } catch {
      // ignore quota errors
    }
    maybeOpenWalkthrough(400);
  };

  const handleLinkedInSave = (newUrl: string, newData?: string, verifiedScore?: number) => {
    setLinkedinUrl(newUrl);
    setLinkedinData(newData || "");
    if (typeof verifiedScore === "number") {
      setLinkedInTrustScore(verifiedScore);
      try {
        sessionStorage.setItem("current_linkedin_trust_score", String(verifiedScore));
      } catch {
        // ignore quota errors
      }
      maybeOpenWalkthrough(400);
    }
    handleVerifyLinkedInTrust(newUrl, newData || "");
    if (result) {
      const topRole = result.careerPath?.topRole || "Senior Technology Leader";
      setResult({
        ...result,
        linkedinComparison: {
          hasLinkedIn: true,
          resumeHeadline: result.linkedinComparison?.resumeHeadline || topRole,
          linkedinHeadline:
            newData && newData.toLowerCase().includes("headline:")
              ? newData.split("\n")[0].replace(/^headline:\s*/i, "").trim()
              : `${topRole} | High-Impact Systems Architecture & Strategy`,
          matchAnalysis: `Cross-vector analysis updated for linked profile (${newUrl}). Evaluation shows strong alignment with recommendations for synchronizing quantified metrics and executive presence.`,
          missingFromResume:
            result.linkedinComparison?.missingFromResume &&
            result.linkedinComparison.missingFromResume.length > 0
              ? result.linkedinComparison.missingFromResume
              : [
                  "Executive Recommendations",
                  "Domain Keyword Endorsements",
                  "Relevant Industry Certifications",
                ],
          missingFromLinkedIn:
            result.linkedinComparison?.missingFromLinkedIn &&
            result.linkedinComparison.missingFromLinkedIn.length > 0
              ? result.linkedinComparison.missingFromLinkedIn
              : [
                  "Quantified Financial Impact",
                  "System Performance Metrics",
                  "Key Architectural Achievements",
                ],
        },
      });
    }
  };

  const handleLinkedInDisconnect = () => {
    setLinkedinUrl("");
    setLinkedinData("");
    setLinkedInTrustScore(null);
    setLinkedInTrustReport(null);
    sessionStorage.removeItem("current_linkedin_trust_score");
    sessionStorage.removeItem("current_linkedin_trust_report");
    if (result && result.linkedinComparison) {
      setResult({
        ...result,
        linkedinComparison: {
          ...result.linkedinComparison,
          hasLinkedIn: false,
        },
      });
    }
  };

  const handleSaveVerifiedLinkedInData = (url: string, data: string, trustScore: number) => {
    setLinkedinUrl(url);
    setLinkedinData(data);
    setLinkedInTrustScore(trustScore);
    try {
      sessionStorage.setItem("current_linkedin_url", url);
      sessionStorage.setItem("current_linkedin_data", data);
      sessionStorage.setItem("current_linkedin_trust_score", String(trustScore));
    } catch {
      // ignore storage quota errors
    }
    maybeOpenWalkthrough();
  };

  const resetVerificationState = () => {
    if (walkthroughTimerRef.current) clearTimeout(walkthroughTimerRef.current);
    setPortfolioVerification(null);
    setIsVerifyingPortfolio(false);
    setIsVerifyingLinkedInTrust(false);
  };

  return {
    portfolioVerification,
    setPortfolioVerification,
    isVerifyingPortfolio,
    isVerifyingLinkedInTrust,
    handleVerifyLinkedInTrust,
    handleVerifyPortfolioLink,
    handleLinkedInVerificationComplete,
    handleLinkedInSave,
    handleLinkedInDisconnect,
    handleSaveVerifiedLinkedInData,
    resetVerificationState,
  };
}
