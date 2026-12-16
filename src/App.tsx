import React, { useState, useCallback, useRef, useEffect, lazy, Suspense } from "react";
import { useDropzone } from "react-dropzone";
import { BrainCircuit } from "lucide-react";
import { useSessionHistory } from "./hooks/useSessionHistory";
import { useResumeExports } from "./hooks/useResumeExports";
import { useResumeAnalysis } from "./hooks/useResumeAnalysis";
import { useBatchPatchWorkflow } from "./hooks/useBatchPatchWorkflow";
import type { AtsResumeData } from "./utils/docxExport";
import { StudioHeaderNav } from "./components/StudioHeaderNav";
import { PurgeAndGuideModals } from "./components/PurgeAndGuideModals";
import { WorkspaceDashboardHeader } from "./components/WorkspaceDashboardHeader";
import {
  WorkspaceTabsSection,
  LazyPanelFallback,
  type StudioTabId,
} from "./components/WorkspaceTabsSection";
import { WorkspaceOverlayHost } from "./components/WorkspaceOverlayHost";
import { normalizeAnalysisResult } from "./utils/normalizeAnalysisResult";
import { LandingWorkspace, type PortfolioVerificationState } from "./components/LandingWorkspace";
import type { AnalysisHistoryItem } from "./components/SessionHistoryDrawer";
import type { StickyNoteData, HighlightData } from "./components/PdfAnnotatorPanel";
import { purgeBrowserSessionStorage } from "./utils/sessionPrivacy";
import { apiFetchWithTimeout } from "./utils/apiError";
import {
  AnalysisResult,
  AtsChatMessage,
  AtsChatModelMode,
  AtsChatPersona,
  AtsResumePatch,
} from "./types";

const DeltaComparisonOverlay = lazy(() =>
  import("./components/DeltaComparisonOverlay").then((m) => ({
    default: m.DeltaComparisonOverlay,
  }))
);

const createInitialCopilotMessages = (): AtsChatMessage[] => [
  {
    id: "copilot_init",
    role: "model",
    text: "I scanned your resume against the target role. Ask what is missing for a crisp breakdown, or click any quick gap check to get one-click resume fixes.",
    timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    persona: "scanner",
    modelUsed: "gemini-4-hydrogen",
    followUpPrompts: [
      "Find what is missing for this job",
      "Fix my weakest bullets",
    ],
  },
];

export default function App() {
  const printRef = useRef<HTMLDivElement>(null);
  const fullReportPrintRef = useRef<HTMLDivElement>(null);

  const [selectedSkillToFrame, setSelectedSkillToFrame] = useState<string | null>(null);

  const handleMissingSkillClick = (skillName: string) => {
    setSelectedSkillToFrame(skillName);
    setIsResumeBuilderOpen(true);
  };

  const [file, setFile] = useState<File | null>(null);
  const [resumeInputMode, setResumeInputMode] = useState<"file" | "paste">("file");
  const [pastedResumeText, setPastedResumeText] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [linkedinData, setLinkedinData] = useState("");
  const [portfolioUrl, setPortfolioUrl] = useState("");
  const [portfolioVerification, setPortfolioVerification] = useState<{
    status: "verified" | "unreachable" | "invalid_url" | "missing_excluded";
    provider?: "github" | "portfolio";
    profileHandle?: string;
    normalizedUrl?: string;
    publicRepos?: number;
    topLanguages?: string[];
    highlights?: string[];
    summary?: string;
    error?: string;
  } | null>(null);
  const [isVerifyingPortfolio, setIsVerifyingPortfolio] = useState(false);
  const [isConnectLinkedInModalOpen, setIsConnectLinkedInModalOpen] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSessionPurged, setIsSessionPurged] = useState(false);
  const [currentTheme, setCurrentTheme] = useState<string>(() => {
    try {
      const saved = localStorage.getItem("resume_analyzer_theme");
      return saved === "figma-dark" ? "figma-dark" : "canva-light";
    } catch {
      return "canva-light";
    }
  });
  const [activeStudioTab, setActiveStudioTab] = useState<StudioTabId>("scorecard");
  const [skillSearchQuery, setSkillSearchQuery] = useState("");
  const [skillStatusFilter, setSkillStatusFilter] = useState<"all" | "matched" | "missing">("all");
  const [checkedActionItems, setCheckedActionItems] = useState<Record<string, boolean>>(() => {
    try {
      const raw = localStorage.getItem("ats_action_checklist_v1");
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });
  useEffect(() => {
    try {
      if (Object.keys(checkedActionItems).length === 0) {
        localStorage.removeItem("ats_action_checklist_v1");
      } else {
        localStorage.setItem("ats_action_checklist_v1", JSON.stringify(checkedActionItems));
      }
    } catch {
      // ignore storage quota failures
    }
  }, [checkedActionItems]);
  const toggleActionItem = (actionKey: string) => {
    setCheckedActionItems((prev) => ({
      ...prev,
      [actionKey]: !prev[actionKey],
    }));
  };
  const [isTraceDrawerOpen, setIsTraceDrawerOpen] = useState(false);
  const [isExportMenuOpen, setIsExportMenuOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isGuideOpen, setIsGuideOpen] = useState(false);

  const isMountedRef = useRef(true);
  const purgeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (purgeTimeoutRef.current) clearTimeout(purgeTimeoutRef.current);
    };
  }, []);

  // Floating Missing Keyword Placement Helper
  const [selectedMissingKeyword, setSelectedMissingKeyword] = useState<string | null>(null);
  const [keywordHelperAnchor, setKeywordHelperAnchor] = useState<{ top: number; left: number } | null>(null);

  // Side-by-Side Version Comparison Modal
  const [isComparisonModalOpen, setIsComparisonModalOpen] = useState(false);

  // PDF Export Preview Modal state
  const [isPdfPreviewOpen, setIsPdfPreviewOpen] = useState(false);

  // LinkedIn Verification & Real-Time Trust Score Modal
  const [isLinkedInVerificationModalOpen, setIsLinkedInVerificationModalOpen] = useState(false);
  const [isShareTrustScoreOpen, setIsShareTrustScoreOpen] = useState(false);
  const [isTrustScoreWalkthroughOpen, setIsTrustScoreWalkthroughOpen] = useState(false);
  const [linkedInTrustScore, setLinkedInTrustScore] = useState<number | null>(null);
  const [linkedInTrustReport, setLinkedInTrustReport] = useState<any | null>(null);
  const [isVerifyingLinkedInTrust, setIsVerifyingLinkedInTrust] = useState(false);

  // Skill visualization mode (clean cloud default, optional D3 force network)
  const [skillVisualizationMode, setSkillVisualizationMode] = useState<"network" | "cloud">("cloud");
  const [linkedInSubView, setLinkedInSubView] = useState<"network" | "trust">("trust");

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
      if (response.ok && data && data.status !== "missing" && data.credibilityScore !== null && data.trustScore !== null) {
        const score = data.credibilityScore ?? data.trustScore;
        setLinkedInTrustScore(score);
        setLinkedInTrustReport(data);
        sessionStorage.setItem("current_linkedin_trust_score", String(score));
        sessionStorage.setItem("current_linkedin_trust_report", JSON.stringify(data));
        if (!linkedinUrl && data.normalizedUrl) {
          setLinkedinUrl(data.normalizedUrl);
        }
        if (!linkedinData && data.synchronizedProfileData) {
          setLinkedinData(data.synchronizedProfileData);
        }

        // Trigger interactive walkthrough if verification completes for the first time
        try {
          const hasSeen = localStorage.getItem("has_seen_trust_score_walkthrough");
          if (!hasSeen) {
            setIsTrustScoreWalkthroughOpen(true);
          }
        } catch {
          // ignore
        }
      } else {
        setLinkedInTrustScore(null);
        setLinkedInTrustReport(null);
      }
    } catch (err) {
      console.error("Failed to verify LinkedIn Trust Score:", err);
    } finally {
      setIsVerifyingLinkedInTrust(false);
    }
  };

  const handleMissingKeywordClick = (keyword: string, e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setSelectedMissingKeyword(keyword);
    setKeywordHelperAnchor({
      top: rect.bottom + window.scrollY + 8,
      left: Math.min(window.innerWidth - 380, Math.max(16, rect.left + window.scrollX - 40)),
    });
  };

  // Load session state
  React.useEffect(() => {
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
    
    if (savedJobDescription) {
      setJobDescription(savedJobDescription);
    }

    if (savedLinkedinUrl) {
      setLinkedinUrl(savedLinkedinUrl);
    }

    if (savedLinkedinData) {
      setLinkedinData(savedLinkedinData);
    }

    if (savedPortfolioUrl) {
      setPortfolioUrl(savedPortfolioUrl);
    }

    if (savedTrustScore) {
      const parsedScore = Number(savedTrustScore);
      if (!Number.isNaN(parsedScore)) {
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
  }, []);

  // Save session state safely
  React.useEffect(() => {
    try {
      if (result) {
        try {
          sessionStorage.setItem("current_analysis_result", JSON.stringify(result));
        } catch {
          const compactResult = result.atsMetadata?.rawText
            ? { ...result, atsMetadata: { ...result.atsMetadata, rawText: result.atsMetadata.rawText.slice(0, 6000) } }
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

  React.useEffect(() => {
    try {
      if (jobDescription) {
        sessionStorage.setItem("current_job_description", jobDescription);
      } else {
        sessionStorage.removeItem("current_job_description");
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [jobDescription]);

  React.useEffect(() => {
    try {
      if (linkedinUrl) {
        sessionStorage.setItem("current_linkedin_url", linkedinUrl);
      } else {
        sessionStorage.removeItem("current_linkedin_url");
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [linkedinUrl]);

  React.useEffect(() => {
    try {
      if (linkedinData) {
        sessionStorage.setItem("current_linkedin_data", linkedinData);
      } else {
        sessionStorage.removeItem("current_linkedin_data");
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [linkedinData]);

  React.useEffect(() => {
    try {
      if (portfolioUrl) {
        sessionStorage.setItem("current_portfolio_url", portfolioUrl);
      } else {
        sessionStorage.removeItem("current_portfolio_url");
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [portfolioUrl]);
  const [isLinkedInModalOpen, setIsLinkedInModalOpen] = useState(false);
  const [isPurgePromptOpen, setIsPurgePromptOpen] = useState(false);
  const [pageSummaries, setPageSummaries] = useState<Record<number, string>>({});
  const [stickyNotes, setStickyNotes] = useState<StickyNoteData[]>([]);
  const [highlights, setHighlights] = useState<HighlightData[]>([]);
  const [snapshotToast, setSnapshotToast] = useState<string | null>(null);
  const [isResumeBuilderOpen, setIsResumeBuilderOpen] = useState(false);
  const [isCopilotDrawerOpen, setIsCopilotDrawerOpen] = useState(false);
  const [sharedResumeData, setSharedResumeData] = useState<AtsResumeData | null>(null);

  const {
    history,
    activeVersionId,
    compareIds,
    setCompareIds,
    editingVersionId,
    editVersionName,
    setEditingVersionId,
    setEditVersionName,
    renameHistoryItem,
    saveToHistory,
    restoreHistoryVersion,
    switchActiveVersion,
    takeSnapshot,
    deleteFromHistory,
    toggleCompare,
    resetHistoryState,
  } = useSessionHistory({
    result,
    file,
    jobDescription,
    sharedResumeData,
    stickyNotes,
    highlights,
    pageSummaries,
    setResult,
    setSharedResumeData,
    setJobDescription,
    setStickyNotes,
    setHighlights,
    setPageSummaries,
    setSnapshotToast,
  });

  const {
    handleFullReportPdfPrint,
    isDownloadingNetworkDossier,
    networkDossierSuccess,
    handleDownloadNetworkDossier,
    exportToExcel,
    exportToCSV,
    resetExportState,
  } = useResumeExports({
    result,
    file,
    linkedinUrl,
    linkedInTrustScore,
    linkedInTrustReport,
    fullReportPrintRef,
    setError,
  });
  const [sharedChatMessages, setSharedChatMessages] = useState<AtsChatMessage[]>(
    createInitialCopilotMessages
  );
  const [sharedChatPersona, setSharedChatPersona] = useState<AtsChatPersona>("scanner");
  const [sharedChatModelMode, setSharedChatModelMode] = useState<AtsChatModelMode>("auto");
  const [pendingPatchToApply, setPendingPatchToApply] = useState<{
    patch: AtsResumePatch;
    messageId: string;
  } | null>(null);

  const {
    isAnalyzing,
    analysisStep,
    elapsedTime,
    clientTraces,
    selectedRecommendation,
    recommendationDetail,
    isGeneratingRecDetail,
    analyzeResume,
    handleExpandRecommendation,
    resetAnalysisLifecycle,
  } = useResumeAnalysis({
    file,
    setFile,
    pastedResumeText,
    jobDescription,
    linkedinUrl,
    linkedinData,
    portfolioUrl,
    setError,
    setResult,
    setSharedResumeData,
    setPendingPatchToApply,
    setSharedChatMessages,
    saveToHistory,
  });

  const [copilotExternalPrompt, setCopilotExternalPrompt] = useState<{
    id: number;
    prompt: string;
  } | null>(null);

  const {
    isBatchApplyingPatches,
    batchUndoSnapshot,
    handleApplyBatchPatchesFromDrawer,
    handleUndoBatchFromDrawer,
    resetBatchPatchState,
  } = useBatchPatchWorkflow({
    result,
    file,
    jobDescription,
    sharedResumeData,
    sharedChatMessages,
    setSharedResumeData,
    setResult,
    setSharedChatMessages,
    setSnapshotToast,
  });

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
      setPortfolioVerification(data);
    } catch {
      setPortfolioVerification({
        status: "unreachable",
        summary: "Unable to verify link right now; omitted without penalty.",
      });
    } finally {
      setIsVerifyingPortfolio(false);
    }
  };

  const handleApplyPatchFromDrawer = (patch: AtsResumePatch, messageId: string) => {
    setPendingPatchToApply({ patch, messageId });
    setIsCopilotDrawerOpen(false);
    setIsResumeBuilderOpen(true);
  };

  const [isExecutiveMode, setIsExecutiveMode] = useState(false);

  const linkedinCopy = `🚀 Just analyzed my resume with Resume Studio! Clear ATS scoring, skill gap analysis, and actionable bullet fixes. #CareerDevelopment #ResumeTips`;

  const [copiedText, setCopiedText] = useState(false);

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(true);
    setTimeout(() => setCopiedText(false), 2000);
  };

  React.useEffect(() => {
    document.documentElement.setAttribute("data-theme", currentTheme);
    document.documentElement.classList.toggle("dark", currentTheme === "figma-dark");
    try {
      localStorage.setItem("resume_analyzer_theme", currentTheme);
    } catch {
      // Ignore storage restrictions
    }
  }, [currentTheme]);

  const purgeSession = () => {
    // Abort any in-flight analysis & clear trace/recommendation state before clearing storage
    resetAnalysisLifecycle();

    // Wipe all sensitive sessionStorage & localStorage keys (preserves UI theme preference only)
    purgeBrowserSessionStorage();

    // Explicitly reset all sensitive React state & open modals/drawers
    setFile(null);
    setPastedResumeText("");
    setResumeInputMode("file");
    setResult(null);
    setJobDescription("");
    setLinkedinUrl("");
    setLinkedinData("");
    setLinkedInTrustScore(null);
    setLinkedInTrustReport(null);
    setPortfolioUrl("");
    setPortfolioVerification(null);
    resetHistoryState();
    resetExportState();
    setStickyNotes([]);
    setHighlights([]);
    setPageSummaries({});
    resetBatchPatchState();
    setError(null);
    setSharedResumeData(null);
    setSharedChatMessages(createInitialCopilotMessages());
    setPendingPatchToApply(null);
    setCopilotExternalPrompt(null);
    setCheckedActionItems({});
    setSelectedMissingKeyword(null);
    setKeywordHelperAnchor(null);
    setSelectedSkillToFrame(null);
    setSkillSearchQuery("");
    setSkillStatusFilter("all");
    setActiveStudioTab("scorecard");

    setIsCopilotDrawerOpen(false);
    setIsHistoryOpen(false);
    setIsComparisonModalOpen(false);
    setIsPdfPreviewOpen(false);
    setIsResumeBuilderOpen(false);
    setIsLinkedInModalOpen(false);
    setIsConnectLinkedInModalOpen(false);
    setIsLinkedInVerificationModalOpen(false);
    setIsShareTrustScoreOpen(false);
    setIsTrustScoreWalkthroughOpen(false);
    setIsExportMenuOpen(false);
    setIsTraceDrawerOpen(false);
    setIsSessionPurged(true);
    setIsPurgePromptOpen(false);

    if (purgeTimeoutRef.current) clearTimeout(purgeTimeoutRef.current);
    purgeTimeoutRef.current = setTimeout(() => {
      if (isMountedRef.current) setIsSessionPurged(false);
    }, 3000);
  };

  const onDrop = useCallback((acceptedFiles: File[], fileRejections: any[]) => {
    if (fileRejections.length > 0) {
      setError(
        `Unsupported file format or file too large. Please upload a PDF, DOCX, or TXT file.`,
      );
      return;
    }
    if (acceptedFiles.length > 0) {
      setFile(acceptedFiles[0]);
      setError(null);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive, isDragReject } =
    useDropzone({
      onDrop,
      accept: {
        "application/pdf": [".pdf"],
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
          [".docx"],
        "text/plain": [".txt"],
      },
      multiple: false,
    });

  const hasLinkedInConnected = Boolean(
    linkedinUrl.trim() ||
    linkedinData.trim() ||
    result?.linkedinComparison?.hasLinkedIn ||
    linkedInTrustScore !== null
  );

  return (
    <div className="min-h-screen">
      <div className="bg-gradient-body"></div>

      {/* Top Studio Navigation */}
      <StudioHeaderNav
        currentTheme={currentTheme}
        onThemeChange={setCurrentTheme}
        hasResult={Boolean(result)}
        historyCount={history.length}
        isHistoryOpen={isHistoryOpen}
        onResetWorkspace={() => {
          setResult(null);
          setFile(null);
        }}
        onOpenBuilder={() => setIsResumeBuilderOpen(true)}
        onOpenGuide={() => setIsGuideOpen(true)}
        onToggleHistory={() => setIsHistoryOpen(!isHistoryOpen)}
      />

      <main className="max-w-7xl mx-auto px-6 py-12">
        <PurgeAndGuideModals
          isGuideOpen={isGuideOpen}
          onCloseGuide={() => setIsGuideOpen(false)}
          isLinkedInModalOpen={isLinkedInModalOpen}
          onCloseLinkedInModal={() => setIsLinkedInModalOpen(false)}
          linkedinCopy={linkedinCopy}
          copiedText={copiedText}
          onCopyLinkedInPost={copyToClipboard}
          isPurgePromptOpen={isPurgePromptOpen}
          onClosePurgePrompt={() => setIsPurgePromptOpen(false)}
          onConfirmPurge={purgeSession}
          isSessionPurged={isSessionPurged}
          snapshotToast={snapshotToast}
        />



          {compareIds.length >= 2 && !result && (
            <Suspense fallback={<LazyPanelFallback />}>
              <DeltaComparisonOverlay
                compareIds={compareIds}
                history={history}
                onExit={() => setCompareIds([])}
                onRestoreVersion={(item) => {
                  restoreHistoryVersion(item);
                  setCompareIds([]);
                }}
              />
            </Suspense>
          )}

          {!result ? (
            <LandingWorkspace
              currentTheme={currentTheme}
              file={file}
              setFile={setFile}
              resumeInputMode={resumeInputMode}
              setResumeInputMode={setResumeInputMode}
              pastedResumeText={pastedResumeText}
              setPastedResumeText={setPastedResumeText}
              jobDescription={jobDescription}
              setJobDescription={setJobDescription}
              linkedinUrl={linkedinUrl}
              setLinkedinUrl={setLinkedinUrl}
              setLinkedinData={setLinkedinData}
              linkedInTrustScore={linkedInTrustScore}
              setLinkedInTrustScore={setLinkedInTrustScore}
              linkedInTrustReport={linkedInTrustReport}
              setLinkedInTrustReport={setLinkedInTrustReport}
              isVerifyingLinkedInTrust={isVerifyingLinkedInTrust}
              portfolioUrl={portfolioUrl}
              setPortfolioUrl={setPortfolioUrl}
              portfolioVerification={portfolioVerification as PortfolioVerificationState | null}
              setPortfolioVerification={
                setPortfolioVerification as React.Dispatch<
                  React.SetStateAction<PortfolioVerificationState | null>
                >
              }
              isVerifyingPortfolio={isVerifyingPortfolio}
              isAnalyzing={isAnalyzing}
              elapsedTime={elapsedTime}
              analysisStep={analysisStep}
              error={error}
              setError={setError}
              getRootProps={getRootProps}
              getInputProps={getInputProps}
              isDragActive={isDragActive}
              isDragReject={isDragReject}
              stickyNotes={stickyNotes}
              setStickyNotes={setStickyNotes}
              highlights={highlights}
              setHighlights={setHighlights}
              pageSummaries={pageSummaries}
              setPageSummaries={setPageSummaries}
              result={result}
              onTakeSnapshot={() => takeSnapshot()}
              onAnalyze={analyzeResume}
              onVerifyLinkedInTrust={handleVerifyLinkedInTrust}
              onVerifyPortfolioLink={handleVerifyPortfolioLink}
              onOpenConnectLinkedInModal={() => setIsConnectLinkedInModalOpen(true)}
              onOpenLinkedInVerificationModal={() => setIsLinkedInVerificationModalOpen(true)}
            />
          ) : (
            <div
              key="dashboard"
              className="space-y-8"
              ref={printRef}
            >
              <WorkspaceDashboardHeader
                result={result}
                file={file}
                history={history}
                activeVersionId={activeVersionId}
                hasLinkedInConnected={hasLinkedInConnected}
                linkedInTrustScore={linkedInTrustScore}
                isExecutiveMode={isExecutiveMode}
                isExportMenuOpen={isExportMenuOpen}
                onSelectScorecardSection={(sectionId, block) => {
                  setActiveStudioTab("scorecard");
                  setTimeout(() => {
                    const el = document.getElementById(sectionId);
                    if (el) el.scrollIntoView({ behavior: "smooth", block });
                  }, 50);
                }}
                onOpenConnectLinkedInModal={() => setIsConnectLinkedInModalOpen(true)}
                onSwitchActiveVersion={switchActiveVersion}
                onTakeSnapshot={(draftName) => takeSnapshot(draftName)}
                onOpenCompareDrafts={(ids) => {
                  setCompareIds(ids);
                  setIsComparisonModalOpen(true);
                }}
                onOpenResumeBuilder={() => setIsResumeBuilderOpen(true)}
                onToggleExecutiveMode={() => setIsExecutiveMode(!isExecutiveMode)}
                onOpenTraceDrawer={() => setIsTraceDrawerOpen(true)}
                onToggleExportMenu={() => setIsExportMenuOpen((prev) => !prev)}
                onCloseExportMenu={() => setIsExportMenuOpen(false)}
                onOpenPdfPreview={() => setIsPdfPreviewOpen(true)}
                onPrintFullReport={handleFullReportPdfPrint}
                onExportExcel={exportToExcel}
                onExportCsv={exportToCSV}
                onResetAnalysis={() => {
                  setResult(null);
                  setFile(null);
                }}
                onFixInCopilot={(prompt) => {
                  setCopilotExternalPrompt({ id: Date.now(), prompt });
                  setIsCopilotDrawerOpen(true);
                }}
              />

              <WorkspaceTabsSection
                result={result}
                file={file}
                activeStudioTab={activeStudioTab}
                onSelectStudioTab={setActiveStudioTab}
                isExecutiveMode={isExecutiveMode}
                hasLinkedInConnected={hasLinkedInConnected}
                linkedinUrl={linkedinUrl}
                linkedinData={linkedinData}
                linkedInTrustScore={linkedInTrustScore}
                linkedInTrustReport={linkedInTrustReport}
                isVerifyingLinkedInTrust={isVerifyingLinkedInTrust}
                linkedInSubView={linkedInSubView}
                onSetLinkedInSubView={setLinkedInSubView}
                isDownloadingNetworkDossier={isDownloadingNetworkDossier}
                networkDossierSuccess={networkDossierSuccess}
                jobDescription={jobDescription}
                skillVisualizationMode={skillVisualizationMode}
                onSetSkillVisualizationMode={setSkillVisualizationMode}
                skillSearchQuery={skillSearchQuery}
                onSetSkillSearchQuery={setSkillSearchQuery}
                skillStatusFilter={skillStatusFilter}
                onSetSkillStatusFilter={setSkillStatusFilter}
                checkedActionItems={checkedActionItems}
                onToggleActionItem={toggleActionItem}
                selectedRecommendation={selectedRecommendation}
                recommendationDetail={recommendationDetail}
                isGeneratingRecDetail={isGeneratingRecDetail}
                onExpandRecommendation={handleExpandRecommendation}
                onOpenResumeBuilder={() => setIsResumeBuilderOpen(true)}
                onPrintFullReport={handleFullReportPdfPrint}
                onOpenPdfPreview={() => setIsPdfPreviewOpen(true)}
                onExportExcel={exportToExcel}
                onOpenConnectLinkedInModal={() => setIsConnectLinkedInModalOpen(true)}
                onOpenLinkedInVerificationModal={() => setIsLinkedInVerificationModalOpen(true)}
                onOpenShareTrustScore={() => setIsShareTrustScoreOpen(true)}
                onOpenWalkthrough={() => setIsTrustScoreWalkthroughOpen(true)}
                onVerifyLinkedInTrust={handleVerifyLinkedInTrust}
                onDownloadNetworkDossier={handleDownloadNetworkDossier}
                onMissingSkillClick={handleMissingSkillClick}
                onMissingKeywordClick={handleMissingKeywordClick}
                onAnalysisUpdated={setResult}
                onFixInCopilot={(prompt) => {
                  setCopilotExternalPrompt({ id: Date.now(), prompt });
                  setIsCopilotDrawerOpen(true);
                }}
                onOpenTraceDrawer={() => setIsTraceDrawerOpen(true)}
              />
            </div>
          )}
      </main>

      <footer className="py-12 border-t border-zinc-200 dark:border-zinc-800/80 text-center mt-16 bg-zinc-50/70 dark:bg-[#09090b]/80 relative">
        <div className="flex items-center justify-center gap-3 mb-4">
          <BrainCircuit className="h-5 w-5 text-[#7e22ce] dark:text-purple-400" />
          <span className="font-display font-black text-sm uppercase tracking-widest text-zinc-900 dark:text-white">
            Executive Career Intelligence
          </span>
        </div>
        <div className="flex justify-center mb-5">
          <button
            type="button"
            onClick={() => setIsPurgePromptOpen(true)}
            className="px-6 py-2 rounded-full bg-rose-500/10 border border-rose-500/25 text-rose-700 dark:text-rose-400 hover:bg-rose-600 hover:text-white transition-colors duration-150 text-[10px] font-black uppercase tracking-widest cursor-pointer"
          >
            Purge Session
          </button>
        </div>
        <p className="text-zinc-500 dark:text-zinc-400 text-[10px] font-bold uppercase tracking-[0.2em]">
          © 2026 Executive Career Intelligence · Browser-local drafts with one-click session purge.
        </p>
      </footer>

      <WorkspaceOverlayHost
        result={result}
        file={file}
        jobDescription={jobDescription}
        linkedinUrl={linkedinUrl}
        linkedinData={linkedinData}
        linkedInTrustScore={linkedInTrustScore}
        linkedInTrustReport={linkedInTrustReport}
        history={history}
        compareIds={compareIds}
        editingVersionId={editingVersionId}
        editVersionName={editVersionName}
        isHistoryOpen={isHistoryOpen}
        isConnectLinkedInModalOpen={isConnectLinkedInModalOpen}
        isLinkedInVerificationModalOpen={isLinkedInVerificationModalOpen}
        isComparisonModalOpen={isComparisonModalOpen}
        isShareTrustScoreOpen={isShareTrustScoreOpen}
        isTrustScoreWalkthroughOpen={isTrustScoreWalkthroughOpen}
        isPdfPreviewOpen={isPdfPreviewOpen}
        selectedMissingKeyword={selectedMissingKeyword}
        keywordHelperAnchor={keywordHelperAnchor}
        isResumeBuilderOpen={isResumeBuilderOpen}
        isCopilotDrawerOpen={isCopilotDrawerOpen}
        isTraceDrawerOpen={isTraceDrawerOpen}
        selectedSkillToFrame={selectedSkillToFrame}
        sharedResumeData={sharedResumeData}
        sharedChatMessages={sharedChatMessages}
        sharedChatPersona={sharedChatPersona}
        sharedChatModelMode={sharedChatModelMode}
        pendingPatchToApply={pendingPatchToApply}
        copilotExternalPrompt={copilotExternalPrompt}
        isBatchApplyingPatches={isBatchApplyingPatches}
        canUndoBatchPatch={Boolean(batchUndoSnapshot)}
        clientTraces={clientTraces}
        fullReportPrintRef={fullReportPrintRef}
        onCloseConnectLinkedInModal={() => setIsConnectLinkedInModalOpen(false)}
        onCloseLinkedInVerificationModal={() => setIsLinkedInVerificationModalOpen(false)}
        onCloseComparisonModal={() => setIsComparisonModalOpen(false)}
        onCloseShareTrustScore={() => setIsShareTrustScoreOpen(false)}
        onOpenShareTrustScore={() => setIsShareTrustScoreOpen(true)}
        onCloseTrustScoreWalkthrough={() => setIsTrustScoreWalkthroughOpen(false)}
        onOpenTrustScoreWalkthrough={() => setIsTrustScoreWalkthroughOpen(true)}
        onClosePdfPreview={() => setIsPdfPreviewOpen(false)}
        onClearMissingKeyword={() => setSelectedMissingKeyword(null)}
        onOpenBuilderForSkill={(kw) => {
          setSelectedSkillToFrame(kw);
          setIsResumeBuilderOpen(true);
        }}
        onCloseHistory={() => setIsHistoryOpen(false)}
        onSetEditingVersionId={setEditingVersionId}
        onSetEditVersionName={setEditVersionName}
        onRenameHistoryItem={renameHistoryItem}
        onTakeSnapshot={() => takeSnapshot()}
        onRestoreHistoryVersion={(item) => restoreHistoryVersion(item)}
        onToggleCompare={toggleCompare}
        onDeleteHistoryItem={deleteFromHistory}
        onOpenComparisonModal={() => setIsComparisonModalOpen(true)}
        onToggleCopilotDrawer={() => setIsCopilotDrawerOpen((prev) => !prev)}
        onCloseCopilotDrawer={() => setIsCopilotDrawerOpen(false)}
        onCloseResumeBuilder={() => setIsResumeBuilderOpen(false)}
        onOpenResumeBuilderFromCopilot={() => {
          setIsCopilotDrawerOpen(false);
          setIsResumeBuilderOpen(true);
        }}
        onCloseTraceDrawer={() => setIsTraceDrawerOpen(false)}
        onSetSharedResumeData={setSharedResumeData}
        onSetSharedChatMessages={setSharedChatMessages}
        onSetSharedChatPersona={setSharedChatPersona}
        onSetSharedChatModelMode={setSharedChatModelMode}
        onClearPendingPatch={() => setPendingPatchToApply(null)}
        onApplyPatchFromDrawer={handleApplyPatchFromDrawer}
        onApplyBatchPatchesFromDrawer={handleApplyBatchPatchesFromDrawer}
        onUndoBatchFromDrawer={handleUndoBatchFromDrawer}
        onLinkedInVerificationComplete={(score, report) => {
          setLinkedInTrustScore(score);
          if (report) setLinkedInTrustReport(report);
          sessionStorage.setItem("current_linkedin_trust_score", String(score));
          try {
            const hasSeen = localStorage.getItem("has_seen_trust_score_walkthrough");
            if (!hasSeen) {
              setTimeout(() => {
                setIsTrustScoreWalkthroughOpen(true);
              }, 400);
            }
          } catch {
            // ignore
          }
        }}
        onLinkedInSave={(newUrl, newData, verifiedScore) => {
          setLinkedinUrl(newUrl);
          setLinkedinData(newData || "");
          if (typeof verifiedScore === "number") {
            setLinkedInTrustScore(verifiedScore);
            sessionStorage.setItem("current_linkedin_trust_score", String(verifiedScore));
            try {
              const hasSeen = localStorage.getItem("has_seen_trust_score_walkthrough");
              if (!hasSeen) {
                setTimeout(() => {
                  setIsTrustScoreWalkthroughOpen(true);
                }, 400);
              }
            } catch {
              // ignore
            }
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
        }}
        onLinkedInDisconnect={() => {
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
        }}
        onSaveVerifiedLinkedInData={(url, data, trustScore) => {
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
          try {
            const hasSeen = localStorage.getItem("has_seen_trust_score_walkthrough");
            if (!hasSeen) {
              setIsTrustScoreWalkthroughOpen(true);
            }
          } catch {
            // ignore
          }
        }}
      />
    </div>
  );
}
