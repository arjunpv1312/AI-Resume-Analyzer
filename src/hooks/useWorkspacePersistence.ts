import { useEffect, useState, type Dispatch, type SetStateAction } from "react";
import type { AnalysisResult } from "../types";
import { normalizeAnalysisResult } from "../utils/normalizeAnalysisResult";

interface UseWorkspacePersistenceOptions {
  result: AnalysisResult | null;
  jobDescription: string;
  linkedinUrl: string;
  linkedinData: string;
  portfolioUrl: string;
  setResult: Dispatch<SetStateAction<AnalysisResult | null>>;
  setJobDescription: Dispatch<SetStateAction<string>>;
  setLinkedinUrl: Dispatch<SetStateAction<string>>;
  setLinkedinData: Dispatch<SetStateAction<string>>;
  setPortfolioUrl: Dispatch<SetStateAction<string>>;
  setLinkedInTrustScore: Dispatch<SetStateAction<number | null>>;
  setLinkedInTrustReport: Dispatch<SetStateAction<any | null>>;
}

function writeOrRemoveSessionKey(key: string, value: string): void {
  try {
    if (value) {
      sessionStorage.setItem(key, value);
    } else {
      sessionStorage.removeItem(key);
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function useWorkspacePersistence({
  result,
  jobDescription,
  linkedinUrl,
  linkedinData,
  portfolioUrl,
  setResult,
  setJobDescription,
  setLinkedinUrl,
  setLinkedinData,
  setPortfolioUrl,
  setLinkedInTrustScore,
  setLinkedInTrustReport,
}: UseWorkspacePersistenceOptions) {
  const [currentTheme, setCurrentTheme] = useState<string>(() => {
    try {
      const saved = localStorage.getItem("resume_analyzer_theme");
      return saved === "figma-dark" ? "figma-dark" : "canva-light";
    } catch {
      return "canva-light";
    }
  });

  const [checkedActionItems, setCheckedActionItems] = useState<Record<string, boolean>>(() => {
    try {
      const raw = localStorage.getItem("ats_action_checklist_v1");
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  // Sync theme to document root and localStorage
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", currentTheme);
    document.documentElement.classList.toggle("dark", currentTheme === "figma-dark");
    try {
      localStorage.setItem("resume_analyzer_theme", currentTheme);
    } catch {
      // Ignore storage restrictions
    }
  }, [currentTheme]);

  // Persist action checklist
  useEffect(() => {
    try {
      if (Object.keys(checkedActionItems).length === 0) {
        localStorage.removeItem("ats_action_checklist_v1");
      } else {
        localStorage.setItem("ats_action_checklist_v1", JSON.stringify(checkedActionItems));
      }
    } catch {
      // Ignore storage quota failures
    }
  }, [checkedActionItems]);

  // Hydrate session state once on mount
  useEffect(() => {
    const savedResult = sessionStorage.getItem("current_analysis_result");
    const savedJobDescription = sessionStorage.getItem("current_job_description");
    const savedLinkedinUrl = sessionStorage.getItem("current_linkedin_url");
    const savedLinkedinData = sessionStorage.getItem("current_linkedin_data");
    const savedPortfolioUrl = sessionStorage.getItem("current_portfolio_url");
    const savedTrustScore = sessionStorage.getItem("current_linkedin_trust_score");
    const savedTrustReport = sessionStorage.getItem("current_linkedin_trust_report");

    if (savedResult) {
      try {
        setResult(normalizeAnalysisResult(JSON.parse(savedResult)) as AnalysisResult);
      } catch (e) {
        console.error("Failed to parse session result", e);
        sessionStorage.removeItem("current_analysis_result");
      }
    }
    if (savedJobDescription) setJobDescription(savedJobDescription);
    if (savedLinkedinUrl) setLinkedinUrl(savedLinkedinUrl);
    if (savedLinkedinData) setLinkedinData(savedLinkedinData);
    if (savedPortfolioUrl) setPortfolioUrl(savedPortfolioUrl);

    if (savedTrustScore) {
      const parsedScore = Number(savedTrustScore);
      if (Number.isFinite(parsedScore)) {
        setLinkedInTrustScore(parsedScore);
      }
    }
    if (savedTrustReport) {
      try {
        setLinkedInTrustReport(JSON.parse(savedTrustReport));
      } catch (e) {
        console.error("Failed to parse saved trust report", e);
      }
    }
  }, [
    setJobDescription,
    setLinkedInTrustReport,
    setLinkedInTrustScore,
    setLinkedinData,
    setLinkedinUrl,
    setPortfolioUrl,
    setResult,
  ]);

  // Persist current analysis result with quota compaction fallback
  useEffect(() => {
    try {
      if (result) {
        try {
          sessionStorage.setItem("current_analysis_result", JSON.stringify(result));
        } catch {
          const compactResult = result.atsMetadata?.rawText
            ? {
                ...result,
                atsMetadata: {
                  ...result.atsMetadata,
                  rawText: result.atsMetadata.rawText.slice(0, 6000),
                },
              }
            : result;
          sessionStorage.setItem("current_analysis_result", JSON.stringify(compactResult));
        }
      } else {
        sessionStorage.removeItem("current_analysis_result");
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [result]);

  useEffect(() => {
    writeOrRemoveSessionKey("current_job_description", jobDescription);
  }, [jobDescription]);

  useEffect(() => {
    writeOrRemoveSessionKey("current_linkedin_url", linkedinUrl);
  }, [linkedinUrl]);

  useEffect(() => {
    writeOrRemoveSessionKey("current_linkedin_data", linkedinData);
  }, [linkedinData]);

  useEffect(() => {
    writeOrRemoveSessionKey("current_portfolio_url", portfolioUrl);
  }, [portfolioUrl]);

  const toggleActionItem = (actionKey: string) => {
    setCheckedActionItems((prev) => ({
      ...prev,
      [actionKey]: !prev[actionKey],
    }));
  };

  return {
    currentTheme,
    setCurrentTheme,
    checkedActionItems,
    setCheckedActionItems,
    toggleActionItem,
  };
}
