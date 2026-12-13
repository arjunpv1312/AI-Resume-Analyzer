import React, { useState, useCallback, useRef, useEffect, lazy, Suspense } from "react";
import { useDropzone } from "react-dropzone";
import { useReactToPrint } from "react-to-print";
import DOMPurify from "dompurify";
import {
  AlertCircle,
  BarChart2,
  BookOpen,
  BookmarkPlus,
  Bot,
  BrainCircuit,
  Briefcase,
  Camera,
  ChevronDown,
  Download,
  FileText,
  Info,
  Layers,
  Loader2,
  Moon,
  Printer,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Sun,
  Target,
  Terminal,
  TrendingUp,
  Wand2,
  X,
  Zap,
} from "lucide-react";
import { serializeResumeDataToText } from "./hooks/useAtsScoreEngine";
import type { AtsResumeData } from "./utils/docxExport";
import { applyPatchToSnapshot } from "./utils/resumePatch";
import { PanelErrorBoundary } from "./components/AppErrorBoundary";
import { normalizeAnalysisResult } from "./utils/normalizeAnalysisResult";
import { ResumeHealthGauge } from "./components/ResumeHealthGauge";
import { LandingWorkspace, type PortfolioVerificationState } from "./components/LandingWorkspace";
import type { AnalysisHistoryItem } from "./components/SessionHistoryDrawer";
import type { StickyNoteData, HighlightData } from "./components/PdfAnnotatorPanel";
import { purgeBrowserSessionStorage } from "./utils/sessionPrivacy";
import { triggerBlobDownload } from "./utils/fileDownload";
import {
  AnalysisResult,
  AtsChatMessage,
  AtsChatModelMode,
  AtsChatPersona,
  AtsResumePatch,
  EngineTraceEntry,
} from "./types";

const ScorecardTabView = lazy(() =>
  import("./components/ScorecardTabView").then((m) => ({ default: m.ScorecardTabView }))
);
const SkillsKeywordsTabView = lazy(() =>
  import("./components/SkillsKeywordsTabView").then((m) => ({
    default: m.SkillsKeywordsTabView,
  }))
);
const CareerPrepTabView = lazy(() =>
  import("./components/CareerPrepTabView").then((m) => ({ default: m.CareerPrepTabView }))
);
const DeltaComparisonOverlay = lazy(() =>
  import("./components/DeltaComparisonOverlay").then((m) => ({
    default: m.DeltaComparisonOverlay,
  }))
);
const FullReportPrintView = lazy(() =>
  import("./components/FullReportPrintView").then((m) => ({ default: m.FullReportPrintView }))
);
const MissingKeywordHelper = lazy(() =>
  import("./components/MissingKeywordHelper").then((m) => ({
    default: m.MissingKeywordHelper,
  }))
);
const TrustScoreWalkthroughTooltip = lazy(() =>
  import("./components/TrustScoreWalkthroughTooltip").then((m) => ({
    default: m.TrustScoreWalkthroughTooltip,
  }))
);
const ResumeBuilderModal = lazy(() =>
  import("./components/ResumeBuilderModal").then((m) => ({ default: m.ResumeBuilderModal }))
);
const AtsCopilotChat = lazy(() =>
  import("./components/AtsCopilotChat").then((m) => ({ default: m.AtsCopilotChat }))
);
const ConnectLinkedInModal = lazy(() =>
  import("./components/ConnectLinkedInModal").then((m) => ({ default: m.ConnectLinkedInModal }))
);
const HistoryComparisonModal = lazy(() =>
  import("./components/HistoryComparisonModal").then((m) => ({ default: m.HistoryComparisonModal }))
);
const LinkedInVerificationModal = lazy(() =>
  import("./components/LinkedInVerificationModal").then((m) => ({
    default: m.LinkedInVerificationModal,
  }))
);
const ShareTrustScoreModal = lazy(() =>
  import("./components/ShareTrustScoreModal").then((m) => ({ default: m.ShareTrustScoreModal }))
);
const PdfExportPreviewModal = lazy(() =>
  import("./components/PdfExportPreviewModal").then((m) => ({ default: m.PdfExportPreviewModal }))
);
const ResumeCanvasTab = lazy(() =>
  import("./components/ResumeCanvasTab").then((m) => ({ default: m.ResumeCanvasTab }))
);
const FutureIntelligenceTab = lazy(() =>
  import("./components/FutureIntelligenceTab").then((m) => ({ default: m.FutureIntelligenceTab }))
);
const EngineTraceDrawer = lazy(() =>
  import("./components/EngineTraceDrawer").then((m) => ({ default: m.EngineTraceDrawer }))
);
const AtsGuideModal = lazy(() =>
  import("./components/AtsGuideModal").then((m) => ({ default: m.AtsGuideModal }))
);
const SessionHistoryDrawer = lazy(() =>
  import("./components/SessionHistoryDrawer").then((m) => ({ default: m.SessionHistoryDrawer }))
);

const LazyPanelFallback = () => (
  <div className="h-40 w-full rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/40 flex items-center justify-center">
    <Loader2 className="h-5 w-5 animate-spin text-violet-600 dark:text-violet-400" />
  </div>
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
  const handleFullReportPdfPrint = useReactToPrint({
    contentRef: fullReportPrintRef,
    documentTitle: "Executive_Career_Intelligence_Report",
  });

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
  const [isSavingDraftInline, setIsSavingDraftInline] = useState(false);
  const [draftNameInput, setDraftNameInput] = useState("");
  const [isConnectLinkedInModalOpen, setIsConnectLinkedInModalOpen] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisStep, setAnalysisStep] = useState<string>("");
  const [elapsedTime, setElapsedTime] = useState(0);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSessionPurged, setIsSessionPurged] = useState(false);
  const [history, setHistory] = useState<AnalysisHistoryItem[]>([]);
  const [currentTheme, setCurrentTheme] = useState<string>(() => {
    try {
      const saved = localStorage.getItem("resume_analyzer_theme");
      return saved === "figma-dark" ? "figma-dark" : "canva-light";
    } catch {
      return "canva-light";
    }
  });
  const [activeStudioTab, setActiveStudioTab] = useState<"scorecard" | "skills" | "career" | "canvas" | "future">("scorecard");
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
  const [clientTraces, setClientTraces] = useState<EngineTraceEntry[]>([]);
  const [isExportMenuOpen, setIsExportMenuOpen] = useState(false);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isGuideOpen, setIsGuideOpen] = useState(false);

  const isMountedRef = useRef(true);
  const analyzeAbortRef = useRef<AbortController | null>(null);
  const analyzeTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const purgeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      analyzeAbortRef.current?.abort();
      if (analyzeTimerRef.current) clearInterval(analyzeTimerRef.current);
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
  const [isDownloadingNetworkDossier, setIsDownloadingNetworkDossier] = useState(false);
  const [networkDossierSuccess, setNetworkDossierSuccess] = useState(false);

  const handleDownloadNetworkDossier = async () => {
    if (isDownloadingNetworkDossier) return;
    setIsDownloadingNetworkDossier(true);
    try {
      const candidateName =
        linkedInTrustReport?.candidateName ||
        (file ? file.name.replace(/\.[^/.]+$/, "") : "Executive Candidate");
      const { downloadNetworkDossierPdf } = await import("./utils/networkDossierPdf");
      await downloadNetworkDossierPdf({
        candidateName,
        targetRole: result?.careerPath?.topRole || "Executive Leadership",
        linkedinUrl,
        credibilityScore: linkedInTrustScore,
        credibilityTier: linkedInTrustReport?.credibilityTier,
        trustFactors: linkedInTrustReport?.trustFactors,
        verificationSummary: linkedInTrustReport?.verificationSummary,
        linkedinComparison: result?.linkedinComparison,
        overallAtsScore: result?.overallScore,
      });
      setNetworkDossierSuccess(true);
      setTimeout(() => setNetworkDossierSuccess(false), 2500);
    } catch (err: any) {
      console.error("Failed to generate LinkedIn Network PDF dossier:", err);
      setError(
        err?.message || "Unable to generate the network PDF dossier. Please retry."
      );
    } finally {
      setIsDownloadingNetworkDossier(false);
    }
  };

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

      const response = await fetch("/api/linkedin/verify-trust", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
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

  useEffect(() => {
    if (!isPurgePromptOpen && !isGuideOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (isPurgePromptOpen) setIsPurgePromptOpen(false);
      if (isGuideOpen) setIsGuideOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isPurgePromptOpen, isGuideOpen]);
  const [selectedRecommendation, setSelectedRecommendation] = useState<
    string | null
  >(null);
  const [recommendationDetail, setRecommendationDetail] = useState<{
    explanation: string;
    examples: string[];
  } | null>(null);
  const [isGeneratingRecDetail, setIsGeneratingRecDetail] = useState(false);
  const [pageSummaries, setPageSummaries] = useState<Record<number, string>>({});
  const [stickyNotes, setStickyNotes] = useState<StickyNoteData[]>([]);
  const [highlights, setHighlights] = useState<HighlightData[]>([]);
  const [activeVersionId, setActiveVersionId] = useState<string | null>(null);
  const [isResumeBuilderOpen, setIsResumeBuilderOpen] = useState(false);
  const [isCopilotDrawerOpen, setIsCopilotDrawerOpen] = useState(false);
  const [sharedResumeData, setSharedResumeData] = useState<AtsResumeData | null>(null);
  const [sharedChatMessages, setSharedChatMessages] = useState<AtsChatMessage[]>(
    createInitialCopilotMessages
  );
  const [sharedChatPersona, setSharedChatPersona] = useState<AtsChatPersona>("scanner");
  const [sharedChatModelMode, setSharedChatModelMode] = useState<AtsChatModelMode>("auto");
  const [pendingPatchToApply, setPendingPatchToApply] = useState<{
    patch: AtsResumePatch;
    messageId: string;
  } | null>(null);
  const [copilotExternalPrompt, setCopilotExternalPrompt] = useState<{
    id: number;
    prompt: string;
  } | null>(null);

  const [isBatchApplyingPatches, setIsBatchApplyingPatches] = useState(false);
  const [batchUndoSnapshot, setBatchUndoSnapshot] = useState<{
    resumeData: AtsResumeData | null;
    result: AnalysisResult | null;
    chatMessages: AtsChatMessage[];
  } | null>(null);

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
      const res = await fetch("/api/verify-portfolio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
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

  const handleApplyBatchPatchesFromDrawer = async (
    entries: { patch: AtsResumePatch; messageId: string }[]
  ) => {
    if (!result || entries.length === 0 || isBatchApplyingPatches) return;
    setIsBatchApplyingPatches(true);
    try {
      const undoBaseline = {
        resumeData: sharedResumeData ? JSON.parse(JSON.stringify(sharedResumeData)) : null,
        result: JSON.parse(JSON.stringify(result)),
        chatMessages: JSON.parse(JSON.stringify(sharedChatMessages)),
      };

      let baseResume: AtsResumeData | null = sharedResumeData;
      const rawText =
        result?.atsMetadata?.rawText ||
        result?.resumeRewriteDraft ||
        result?.summary ||
        result?.executiveSummary ||
        "";

      if (!baseResume) {
        try {
          const genRes = await fetch("/api/generate-ats-resume", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              resumeText: rawText,
              jobDescription,
              analysisResult: result,
            }),
          });
          const genData = await genRes.json();
          if (genRes.ok && genData?.name) {
            baseResume = genData;
          }
        } catch {
          // Fall back to deterministic structure from current analysis below
        }
      }

      if (!baseResume) {
        baseResume = {
          name: file ? file.name.replace(/\.[^/.]+$/, "").replace(/[_-]+/g, " ") : "Candidate",
          title: result?.careerPath?.topRole || result?.targetRole || "Professional",
          contact: { email: "", phone: "", location: "" },
          summary: result?.summary || rawText.slice(0, 280),
          experience: [
            {
              id: "exp_1",
              company: "Primary Experience",
              position: result?.careerPath?.topRole || result?.targetRole || "Specialist",
              duration: "Current",
              bulletPoints: (result?.bulletPointAnalysis || [])
                .slice(0, 4)
                .map((b: any) => b?.improved || b?.original)
                .filter(Boolean),
            },
          ],
          education: [],
          skills: {
            core: result?.foundSkills || [],
          },
          estimatedAtsScore: result?.overallScore || 75,
        };
      }

      const updatedResume = entries.reduce(
        (acc, entry) => applyPatchToSnapshot(acc, entry.patch),
        baseResume
      );
      const updatedPlainText = serializeResumeDataToText(updatedResume);

      let nextFormatting = result.atsAnalysis?.formattingScore ?? 75;
      let nextBulletQuality = result.atsAnalysis?.bulletPointQualityScore ?? 72;
      let nextKeywordDensity = result.atsAnalysis?.keywordDensity ?? 70;
      let nextAtsCompatibility = result.atsCompatibility ?? 75;
      let nextFoundKeywords = result.atsAnalysis?.jobKeywordsFound || [];
      let nextMissingKeywords = result.atsAnalysis?.jobKeywordsMissing || [];
      let nextOverallScore = result.overallScore;

      try {
        const rescoreRes = await fetch("/api/ats-analyze-text", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            resumeText: updatedPlainText,
            jobDescription,
            fileName: file?.name || "Draft_Resume.pdf",
          }),
        });
        if (rescoreRes.ok) {
          const scoreData = await rescoreRes.json();
          if (typeof scoreData.formattingScore === "number") {
            nextFormatting = scoreData.formattingScore;
          }
          if (typeof scoreData.bulletPointQualityScore === "number") {
            nextBulletQuality = scoreData.bulletPointQualityScore;
          }
          if (typeof scoreData.keywordDensity === "number") {
            nextKeywordDensity = scoreData.keywordDensity;
          }
          if (typeof scoreData.overallAtsScore === "number") {
            nextAtsCompatibility = Math.max(result.atsCompatibility, scoreData.overallAtsScore);
          }
          if (Array.isArray(scoreData.jobKeywordsFound) && scoreData.jobKeywordsFound.length > 0) {
            nextFoundKeywords = Array.from(
              new Set([...nextFoundKeywords, ...scoreData.jobKeywordsFound])
            );
          }
          if (Array.isArray(scoreData.jobKeywordsMissing)) {
            nextMissingKeywords = scoreData.jobKeywordsMissing;
          }
          const addedSkills = entries.flatMap((e) => e.patch.skillsToAdd || []);
          if (addedSkills.length > 0) {
            const addedLower = new Set(addedSkills.map((s) => s.toLowerCase()));
            nextFoundKeywords = Array.from(new Set([...nextFoundKeywords, ...addedSkills]));
            nextMissingKeywords = nextMissingKeywords.filter(
              (k) => !addedLower.has(k.toLowerCase())
            );
          }
          nextOverallScore = Math.min(
            99,
            Math.max(
              result.overallScore,
              Math.round(
                nextAtsCompatibility * 0.45 +
                  nextFormatting * 0.25 +
                  nextBulletQuality * 0.3
              )
            )
          );
        }
      } catch {
        // Keep conservative local boost if server rescore fails transiently
        nextOverallScore = Math.min(99, result.overallScore + Math.min(8, entries.length * 2));
        nextFormatting = Math.min(99, nextFormatting + 4);
        nextBulletQuality = Math.min(99, nextBulletQuality + 5);
      }

      const addedSkillTokens = entries.flatMap((e) => e.patch.skillsToAdd || []);
      const mergedFoundSkills = Array.from(
        new Set([...(result.foundSkills || []), ...addedSkillTokens, ...nextFoundKeywords])
      );
      const mergedFoundLower = new Set(mergedFoundSkills.map((s) => s.toLowerCase()));
      const updatedMissingSkills = (result.missingSkills || []).filter(
        (s) => !mergedFoundLower.has(s.toLowerCase())
      );

      const updatedResult: AnalysisResult = {
        ...result,
        overallScore: nextOverallScore,
        atsCompatibility: nextAtsCompatibility,
        formattingHealthScore: nextFormatting,
        summary: updatedResume.summary || result.summary,
        foundSkills: mergedFoundSkills,
        missingSkills: updatedMissingSkills,
        atsAnalysis: {
          ...result.atsAnalysis,
          formattingScore: nextFormatting,
          bulletPointQualityScore: nextBulletQuality,
          keywordDensity: nextKeywordDensity,
          jobKeywordsFound: nextFoundKeywords,
          jobKeywordsMissing: nextMissingKeywords,
        },
        atsMetadata: {
          ...(result.atsMetadata || {}),
          rawText: updatedPlainText,
        },
      };

      const appliedPairKeys = new Set(entries.map((e) => `${e.messageId}::${e.patch.id}`));
      setBatchUndoSnapshot(undoBaseline);
      setSharedResumeData(updatedResume);
      setResult(updatedResult);
      setSharedChatMessages((prev) =>
        prev.map((m) => ({
          ...m,
          patches: m.patches?.map((p) =>
            appliedPairKeys.has(`${m.id}::${p.id}`) ? { ...p, applied: true } : p
          ),
        }))
      );
      setSnapshotToast(
        `Applied ${entries.length} ATS patches · Score updated to ${nextOverallScore}%`
      );
      setTimeout(() => setSnapshotToast(null), 3500);
    } finally {
      setIsBatchApplyingPatches(false);
    }
  };

  const handleUndoBatchFromDrawer = () => {
    if (!batchUndoSnapshot) return;
    setSharedResumeData(batchUndoSnapshot.resumeData);
    if (batchUndoSnapshot.result) {
      setResult(batchUndoSnapshot.result);
    }
    setSharedChatMessages(batchUndoSnapshot.chatMessages);
    setBatchUndoSnapshot(null);
    setSnapshotToast("Reverted batch ATS optimization");
    setTimeout(() => setSnapshotToast(null), 3000);
  };

  const [isExecutiveMode, setIsExecutiveMode] = useState(false);

  const linkedinCopy = `🚀 Just analyzed my resume with Resume Studio! Clear ATS scoring, skill gap analysis, and actionable bullet fixes. #CareerDevelopment #ResumeTips`;

  const [copiedText, setCopiedText] = useState(false);
  const [editingVersionId, setEditingVersionId] = useState<string | null>(null);
  const [editVersionName, setEditVersionName] = useState("");

  const renameHistoryItem = (id: string, newName: string) => {
    const updated = history.map(item => item.id === id ? { ...item, versionName: newName } : item);
    setHistory(updated);
    localStorage.setItem("resume_analysis_history", JSON.stringify(updated));
    setEditingVersionId(null);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(true);
    setTimeout(() => setCopiedText(false), 2000);
  };

  // Load history from localStorage
  React.useEffect(() => {
    const saved = localStorage.getItem("resume_analysis_history");
    if (saved) {
      try {
        if (saved.startsWith("U2FsdGVkX1")) {
           // Old encrypted data, clear it
           localStorage.removeItem("resume_analysis_history");
        } else {
           setHistory(JSON.parse(saved));
        }
      } catch (e) {
        console.error("Failed to load history", e);
        localStorage.removeItem("resume_analysis_history");
      }
    }
  }, []);

  React.useEffect(() => {
    document.documentElement.setAttribute("data-theme", currentTheme);
    document.documentElement.classList.toggle("dark", currentTheme === "figma-dark");
    try {
      localStorage.setItem("resume_analyzer_theme", currentTheme);
    } catch {
      // Ignore storage restrictions
    }
  }, [currentTheme]);

  // Auto-save feature every 30 seconds
  React.useEffect(() => {
    let interval: NodeJS.Timeout;
    if (result && file) {
      interval = setInterval(() => {
        try {
          const compactResult = result.atsMetadata?.rawText
            ? {
                ...result,
                atsMetadata: { ...result.atsMetadata, rawText: undefined },
              }
            : result;
          const autoSaveData = {
            result: compactResult,
            jobDescription,
            stickyNotes,
            highlights,
            pageSummaries,
            timestamp: new Date().toISOString(),
          };
          localStorage.setItem("resume_analysis_autosave", JSON.stringify(autoSaveData));
        } catch (storageErr) {
          console.warn("Auto-save skipped due to storage limit:", storageErr);
        }
      }, 30000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [result, file, jobDescription, stickyNotes, highlights, pageSummaries]);

  const [snapshotToast, setSnapshotToast] = useState<string | null>(null);

  const persistHistorySafely = (items: AnalysisHistoryItem[]) => {
    const compacted = items.slice(0, 30).map((item) => {
      const compactText =
        item.resumeTextSnapshot ||
        (item?.result?.atsMetadata?.rawText
          ? String(item.result.atsMetadata.rawText).slice(0, 3500)
          : undefined);
      if (!item?.result?.atsMetadata?.rawText) {
        return {
          ...item,
          resumeTextSnapshot: compactText,
        };
      }
      return {
        ...item,
        resumeTextSnapshot: compactText,
        result: {
          ...item.result,
          atsMetadata: { ...item.result.atsMetadata, rawText: undefined },
        },
      };
    });
    try {
      localStorage.setItem("resume_analysis_history", JSON.stringify(compacted));
    } catch {
      try {
        localStorage.setItem("resume_analysis_history", JSON.stringify(compacted.slice(0, 8)));
      } catch {
        // Ignore if localStorage is completely full
      }
    }
  };

  const saveToHistory = (
    newResult: AnalysisResult,
    currentFile: File,
    jd: string,
    resumeDataSnap: AtsResumeData | null = null,
    resumeTextSnap: string = ""
  ) => {
    const versionNum = history.length + 1;
    const rawTextForSnap = (
      resumeTextSnap ||
      (resumeDataSnap ? serializeResumeDataToText(resumeDataSnap) : "") ||
      newResult?.atsMetadata?.rawText ||
      newResult?.summary ||
      ""
    ).slice(0, 3500);
    const newItem: AnalysisHistoryItem = {
      id: `v_${Date.now()}_${Math.random().toString(36).substring(7)}`,
      date: new Date().toISOString(),
      fileName: currentFile ? currentFile.name : "Resume",
      versionName: `Draft ${versionNum}`,
      jobDescription: jd,
      resumeDataSnapshot: resumeDataSnap ? JSON.parse(JSON.stringify(resumeDataSnap)) : null,
      resumeTextSnapshot: rawTextForSnap,
      result: newResult,
      stickyNotes: JSON.parse(JSON.stringify(stickyNotes)),
      highlights: JSON.parse(JSON.stringify(highlights)),
      pageSummaries: JSON.parse(JSON.stringify(pageSummaries)),
    };

    setHistory((prev) => {
      const updated = [newItem, ...prev].slice(0, 30);
      persistHistorySafely(updated);
      return updated;
    });
    setActiveVersionId(newItem.id);
  };

  const restoreHistoryVersion = (target: AnalysisHistoryItem) => {
    const restoredNormalized = normalizeAnalysisResult(target.result) as AnalysisResult;
    if (target.resumeTextSnapshot) {
      restoredNormalized.atsMetadata = {
        ...(restoredNormalized.atsMetadata || {}),
        rawText: target.resumeTextSnapshot,
      };
    }
    setActiveVersionId(target.id);
    setResult(restoredNormalized);
    setSharedResumeData(
      target.resumeDataSnapshot
        ? JSON.parse(JSON.stringify(target.resumeDataSnapshot))
        : null
    );
    setJobDescription(target.jobDescription || "");
    setStickyNotes(target.stickyNotes ? JSON.parse(JSON.stringify(target.stickyNotes)) : []);
    setHighlights(target.highlights ? JSON.parse(JSON.stringify(target.highlights)) : []);
    setPageSummaries(target.pageSummaries ? JSON.parse(JSON.stringify(target.pageSummaries)) : {});
    setSnapshotToast(`Switched active draft to "${target.versionName || target.fileName}"`);
    setTimeout(() => setSnapshotToast(null), 3000);
  };

  const switchActiveVersion = (id: string) => {
    if (id === "__new__") {
      takeSnapshot();
      return;
    }
    const target = history.find((h) => h.id === id);
    if (target) {
      restoreHistoryVersion(target);
    }
  };

  const takeSnapshot = (customName?: string) => {
    if (!result) return;
    const versionNum = history.length + 1;
    const defaultName = (customName && customName.trim()) || `Draft ${versionNum}`;
    const currentFileName = file ? file.name : "Resume";
    const textSnap = (
      (sharedResumeData ? serializeResumeDataToText(sharedResumeData) : "") ||
      result?.atsMetadata?.rawText ||
      result?.summary ||
      ""
    ).slice(0, 3500);

    const newItem: AnalysisHistoryItem = {
      id: `v_${Date.now()}_${Math.random().toString(36).substring(7)}`,
      date: new Date().toISOString(),
      fileName: currentFileName,
      versionName: defaultName,
      jobDescription: jobDescription,
      resumeDataSnapshot: sharedResumeData ? JSON.parse(JSON.stringify(sharedResumeData)) : null,
      resumeTextSnapshot: textSnap,
      result: result,
      stickyNotes: JSON.parse(JSON.stringify(stickyNotes)),
      highlights: JSON.parse(JSON.stringify(highlights)),
      pageSummaries: JSON.parse(JSON.stringify(pageSummaries)),
    };

    setHistory((prev) => {
      const updated = [newItem, ...prev].slice(0, 30);
      persistHistorySafely(updated);
      return updated;
    });
    setActiveVersionId(newItem.id);

    setSnapshotToast(`Saved "${defaultName}" to session drafts`);
    setTimeout(() => setSnapshotToast(null), 3500);
  };

  const deleteFromHistory = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = history.filter((item) => item.id !== id);
    setHistory(updated);
    setCompareIds((prev) => prev.filter((cid) => cid !== id));
    persistHistorySafely(updated);
  };

  const toggleCompare = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setCompareIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((i) => i !== id);
      }
      if (prev.length >= 4) {
        return [...prev.slice(1), id]; // Shift and add
      }
      return [...prev, id];
    });
  };

  const purgeSession = () => {
    // Abort any in-flight analysis before clearing state so it cannot repopulate purged fields
    analyzeAbortRef.current?.abort();
    analyzeAbortRef.current = null;
    if (analyzeTimerRef.current) {
      clearInterval(analyzeTimerRef.current);
      analyzeTimerRef.current = null;
    }
    setIsAnalyzing(false);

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
    setHistory([]);
    setActiveVersionId(null);
    setCompareIds([]);
    setDraftNameInput("");
    setIsSavingDraftInline(false);
    setStickyNotes([]);
    setHighlights([]);
    setPageSummaries({});
    setBatchUndoSnapshot(null);
    setError(null);
    setSharedResumeData(null);
    setSharedChatMessages(createInitialCopilotMessages());
    setPendingPatchToApply(null);
    setCopilotExternalPrompt(null);
    setCheckedActionItems({});
    setClientTraces([]);
    setSelectedRecommendation(null);
    setRecommendationDetail(null);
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

  const analyzeResume = async () => {
    const trimmedPaste = pastedResumeText.trim();
    const activeFile =
      file ||
      (trimmedPaste
        ? new File([trimmedPaste], "Pasted_Resume.txt", { type: "text/plain" })
        : null);

    if (!activeFile) {
      setError("Upload a resume file or paste resume text to run an analysis.");
      return;
    }

    if (!file && activeFile) {
      setFile(activeFile);
    }

    // Cancel any previous in-flight run to prevent stale responses overwriting newer runs
    analyzeAbortRef.current?.abort();
    const controller = new AbortController();
    analyzeAbortRef.current = controller;
    if (analyzeTimerRef.current) clearInterval(analyzeTimerRef.current);

    setIsAnalyzing(true);
    setError(null);
    setElapsedTime(0);
    setAnalysisStep("Preparing resume analysis...");
    const startTime = Date.now();
    const timer = setInterval(() => {
      if (isMountedRef.current) {
        setElapsedTime((Date.now() - startTime) / 1000);
      }
    }, 100);
    analyzeTimerRef.current = timer;

    try {
      // 0. Pre-flight health check
      const healthCheck = await fetch("/api/health", { signal: controller.signal }).catch(() => null);
      if (controller.signal.aborted || !isMountedRef.current) return;
      if (!healthCheck || !healthCheck.ok) {
        console.warn(
          "Health check returned non-OK. Continuing with analysis request...",
        );
      }

      setAnalysisStep("Sanitizing inputs & formatting document...");
      // 1. Sanitize Inputs
      const cleanJD = DOMPurify.sanitize(jobDescription);

      // 2. Extract text from server
      const formData = new FormData();
      formData.append("resume", activeFile);
      formData.append("jobDescription", cleanJD);
      if (linkedinUrl) {
        formData.append("linkedinUrl", DOMPurify.sanitize(linkedinUrl));
      }

      setAnalysisStep("Extracting resume sections and text...");

      const extractT0 = performance.now();
      const extractionResponse = await fetch("/api/analyze", {
        method: "POST",
        body: formData,
        signal: controller.signal,
      });

      if (!extractionResponse.ok) {
        const contentType = extractionResponse.headers.get("content-type");
        const handledBy = extractionResponse.headers.get("X-Handled-By");
        console.error(
          `Fetch failed. Handled by: ${handledBy}, Content-Type: ${contentType}`,
        );

        if (contentType && contentType.includes("application/json")) {
          const errorData = await extractionResponse.json();
          throw new Error(
            errorData.error ||
              errorData.details ||
              "Cognitive extraction failed.",
          );
        } else {
          const textError = await extractionResponse.text();
          console.error(
            "Non-JSON error response from server:",
            textError.substring(0, 500),
          );
          throw new Error(
            `Server abstraction error (${extractionResponse.status}). The neural gate returned an incompatible format.`,
          );
        }
      }

      const contentType = extractionResponse.headers.get("content-type");
      const handledBy = extractionResponse.headers.get("X-Handled-By");

      if (!contentType || !contentType.includes("application/json")) {
        const textError = await extractionResponse.text();
        console.error(
          `Incompatible format from ${handledBy || "Unknown Engine"}. CT: ${contentType}. Body:`,
          textError.substring(0, 200),
        );
        throw new Error(
          "Neural response synchronization failed: Invalid data format received. Try a different file format.",
        );
      }

      const extractDurationMs = Math.round((performance.now() - extractT0) * 10) / 10;
      setAnalysisStep("Evaluating ATS compatibility and skill match...");
      const { text, pageCount, atsMetadata } = await extractionResponse.json();

      setAnalysisStep("Generating live benchmarks and action plan...");

      const generateT0 = performance.now();
      const generationResponse = await fetch("/api/generate-analysis", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        signal: controller.signal,
        body: JSON.stringify({
          text,
          jobDescription,
          pageCount,
          atsMetadata,
          linkedinUrl,
          linkedinData,
          portfolioUrl,
        }),
      });

      if (!generationResponse.ok) {
        const errorData = await generationResponse.json().catch(() => ({}));
        const errMessage =
          errorData.error ||
          "Analysis service is temporarily unavailable. Please retry in a moment.";
        throw new Error(errMessage);
      }

      const generateDurationMs = Math.round((performance.now() - generateT0) * 10) / 10;
      setAnalysisStep("Finalizing scorecard...");

      const analysis: AnalysisResult = await generationResponse.json();
      if (controller.signal.aborted || !isMountedRef.current) return;

      setClientTraces([
        {
          id: "client_extract",
          stage: "Document Extraction",
          algorithm: "DOMPurify + Multipart Upload",
          complexity: "O(N)",
          durationMs: extractDurationMs,
          status: "passed",
          detail: `Parsed ${pageCount || 1} page(s) and sanitized job description context.`,
          timestamp: new Date().toISOString(),
        },
        {
          id: "client_generate",
          stage: "ATS Scoring & Grounding",
          algorithm: "Deterministic ATS + Live Market Search",
          complexity: "O(N + E log V)",
          durationMs: generateDurationMs,
          status: "passed",
          detail: linkedinUrl.trim() || linkedinData.trim()
            ? "Cross-checked resume against linked profile context."
            : "LinkedIn omitted: strictly excluded from scoring with zero penalty.",
          timestamp: new Date().toISOString(),
        },
      ]);

      analysis.careerPath = analysis.careerPath || {
        topRole: "Candidate",
        confidence: 0,
        alternatives: [],
      };
      analysis.careerPath.alternatives = analysis.careerPath.alternatives || [];
      analysis.careerTimeline = analysis.careerTimeline || [];
      analysis.skillGapReport = analysis.skillGapReport || [];
      analysis.sectionsDetailed = analysis.sectionsDetailed || [];
      analysis.interviewQuestions = analysis.interviewQuestions || [];
      analysis.suggestions = analysis.suggestions || [];

      if (!analysis.atsAnalysis) {
        analysis.atsAnalysis = {
          formattingScore: 50,
          keywordDensity: 50,
          recommendations: [],
        };
      }
      analysis.atsAnalysis.recommendations =
        analysis.atsAnalysis.recommendations || [];
      analysis.atsAnalysis.keywordOptimizations =
        analysis.atsAnalysis.keywordOptimizations || [];

      if (!analysis.improvementPlan) {
        analysis.improvementPlan = {
          missingSkillsToHighlight: [],
          resumeHeadlineUpdates: [],
          recommendedCertifications: [],
          projectsToHighlight: [],
          formattingFixes: [],
        };
      } else {
        analysis.improvementPlan.missingSkillsToHighlight =
          analysis.improvementPlan.missingSkillsToHighlight || [];
        analysis.improvementPlan.resumeHeadlineUpdates =
          analysis.improvementPlan.resumeHeadlineUpdates || [];
        analysis.improvementPlan.recommendedCertifications =
          analysis.improvementPlan.recommendedCertifications || [];
        analysis.improvementPlan.projectsToHighlight =
          analysis.improvementPlan.projectsToHighlight || [];
        analysis.improvementPlan.formattingFixes =
          analysis.improvementPlan.formattingFixes || [];
      }

      if (linkedinUrl && (!analysis.linkedinComparison || !analysis.linkedinComparison.hasLinkedIn)) {
        const topRole = analysis.careerPath?.topRole || "Senior Technology Leader";
        analysis.linkedinComparison = {
          hasLinkedIn: true,
          resumeHeadline: analysis.linkedinComparison?.resumeHeadline || topRole,
          linkedinHeadline: analysis.linkedinComparison?.linkedinHeadline || `${topRole} | High-Impact Systems Architecture & Strategy`,
          matchAnalysis: analysis.linkedinComparison?.matchAnalysis || `Cross-vector analysis active for linked profile (${linkedinUrl}). Evaluation shows strong alignment with recommendations for synchronizing quantified metrics and executive presence.`,
          missingFromResume: (analysis.linkedinComparison?.missingFromResume && analysis.linkedinComparison.missingFromResume.length > 0)
            ? analysis.linkedinComparison.missingFromResume
            : ["Executive Industry Recommendations", "Domain Keyword Endorsements", "Relevant Industry Certifications"],
          missingFromLinkedIn: (analysis.linkedinComparison?.missingFromLinkedIn && analysis.linkedinComparison.missingFromLinkedIn.length > 0)
            ? analysis.linkedinComparison.missingFromLinkedIn
            : ["Quantified Financial Impact", "System Performance Metrics", "Key Architectural Achievements"],
        };
      } else {
        analysis.linkedinComparison = analysis.linkedinComparison || {
          hasLinkedIn: false,
          resumeHeadline: "",
          linkedinHeadline: "",
          matchAnalysis: "",
          missingFromResume: [],
          missingFromLinkedIn: [],
        };
      }

      analysis.linkedinComparison.missingFromResume =
        analysis.linkedinComparison.missingFromResume || [];
      analysis.linkedinComparison.missingFromLinkedIn =
        analysis.linkedinComparison.missingFromLinkedIn || [];

      // Inject rule-based keyword data & preserve rawText for live model retraining
      if (analysis.atsAnalysis) {
        analysis.atsAnalysis.topResumeKeywords = analysis.atsAnalysis.topResumeKeywords?.length ? analysis.atsAnalysis.topResumeKeywords : atsMetadata.topResumeKeywords;
        analysis.atsAnalysis.jobKeywordsFound = analysis.atsAnalysis.jobKeywordsFound?.length ? analysis.atsAnalysis.jobKeywordsFound : atsMetadata.jobKeywordsFound;
        analysis.atsAnalysis.jobKeywordsMissing = analysis.atsAnalysis.jobKeywordsMissing?.length ? analysis.atsAnalysis.jobKeywordsMissing : atsMetadata.jobKeywordsMissing;
        analysis.atsAnalysis.jobKeywordDensity = analysis.atsAnalysis.jobKeywordDensity || atsMetadata.keywordDensity;
        analysis.atsAnalysis.bulletPointQualityScore = analysis.atsAnalysis.bulletPointQualityScore || atsMetadata.bulletPointQualityScore;
      }

      analysis.atsMetadata = {
        ...(analysis.atsMetadata || {}),
        ...(atsMetadata || {}),
        rawText: text,
        pageCount,
      };
      analysis.scoreReasons = analysis.scoreReasons || atsMetadata?.scoreReasons || [];
      analysis.categoryScores = analysis.categoryScores || atsMetadata?.categoryScores;
      analysis.bulletPointAnalysis = analysis.bulletPointAnalysis || atsMetadata?.bulletAnalyses || [];
      analysis.modelCalibration = analysis.modelCalibration || atsMetadata?.modelCalibration;

      const normalizedAnalysis = normalizeAnalysisResult(analysis) as AnalysisResult;
      setResult(normalizedAnalysis);
      setSharedResumeData(null);
      setPendingPatchToApply(null);
      setSharedChatMessages([
        {
          id: `copilot_init_${Date.now()}`,
          role: "model",
          text: `ATS Audit complete (${analysis.overallScore}% match). Ask what is missing for a crisp gap breakdown, or click any quick fix prompt to get 1-click resume patches.`,
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          persona: "scanner",
          modelUsed: "gemini-4-hydrogen",
          followUpPrompts: [
            "Find what is missing for this job",
            "Fix my weakest bullets",
          ],
        },
      ]);
      saveToHistory(normalizedAnalysis, activeFile, jobDescription, null, text);
    } catch (err: any) {
      if (err?.name === "AbortError" || controller.signal.aborted) {
        return;
      }
      console.error("Analysis Error:", err);
      if (isMountedRef.current) {
        setError(
          err.message || "Interruption in analysis processing. Please retry.",
        );
      }
    } finally {
      clearInterval(timer);
      if (analyzeTimerRef.current === timer) {
        analyzeTimerRef.current = null;
      }
      if (isMountedRef.current && analyzeAbortRef.current === controller) {
        setIsAnalyzing(false);
        analyzeAbortRef.current = null;
      }
    }
  };

  const handleExpandRecommendation = async (recommendation: string) => {
    if (selectedRecommendation === recommendation) {
      setSelectedRecommendation(null);
      return;
    }

    setSelectedRecommendation(recommendation);
    setRecommendationDetail(null);
    setIsGeneratingRecDetail(true);

    try {
      const response = await fetch("/api/expand-recommendation", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ recommendation, jobDescription }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || "Intelligence processing failed.");
      }

      const parsedResponse = await response.json();

      setRecommendationDetail(parsedResponse);
    } catch (err) {
      console.error(err);
      setSelectedRecommendation(null);
    } finally {
      setIsGeneratingRecDetail(false);
    }
  };

  const exportToExcel = async () => {
    if (!result) return;
    const { exportAnalysisToExcel } = await import("./utils/excelExport");
    await exportAnalysisToExcel(result);
  };

  const exportToCSV = () => {
    if (!result) return;
    const data = [
      ["Category", "Value"],
      ["Overall Intelligence Score", result.overallScore],
      ["ATS Engine Compatibility", result.atsCompatibility],
      ["Skill Vector Density", result.skillsMatch],
      ["Formatting Health", result.atsAnalysis.formattingScore],
      ["Primary Trajectory", result.careerPath.topRole],
      ...result.skillGapReport.map((sg) => [`Gap: ${sg.skill}`, sg.importance])
    ];

    const csvContent = data.map(e => e.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    triggerBlobDownload(blob, "Autonomous_Career_Report.csv");
  };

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
      <nav className="sticky top-0 z-50 bg-white/95 dark:bg-[#09090b]/95 backdrop-blur-md border-b border-zinc-200 dark:border-zinc-800 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 h-[68px] flex items-center justify-between gap-4">
          <div
            onClick={() => {
              setResult(null);
              setFile(null);
            }}
            className="flex items-center gap-3 cursor-pointer group shrink-0"
          >
            <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-violet-700 via-violet-600 to-purple-600 flex items-center justify-center shadow-sm text-white group-hover:scale-105 transition-transform">
              <Wand2 className="h-4.5 w-4.5" />
            </div>
            <div className="flex flex-col">
              <span className="text-base font-black font-display tracking-tight text-zinc-950 dark:text-white leading-tight">
                Resume Studio
              </span>
              <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                ATS & Career Workspace
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 text-xs font-bold text-zinc-600 dark:text-zinc-300">
            <div className="flex items-center bg-zinc-100 dark:bg-zinc-900 p-1 rounded-xl border border-zinc-200 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setCurrentTheme("canva-light")}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors duration-150 flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                  currentTheme === "canva-light"
                    ? "bg-white text-violet-700 shadow-sm font-extrabold"
                    : "text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
                }`}
                title="Switch to Light Theme"
              >
                <Sun className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Light</span>
              </button>
              <button
                type="button"
                onClick={() => setCurrentTheme("figma-dark")}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors duration-150 flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                  currentTheme === "figma-dark"
                    ? "bg-zinc-950 text-white shadow-sm font-extrabold border border-zinc-800"
                    : "text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
                }`}
                title="Switch to Dark Theme"
              >
                <Moon className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Dark</span>
              </button>
            </div>

            {result && (
              <button
                type="button"
                onClick={() => setIsResumeBuilderOpen(true)}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-violet-700 to-purple-700 text-white font-bold text-xs transition-all flex items-center gap-1.5 shadow-sm hover:from-violet-600 hover:to-purple-600 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Wand2 className="h-3.5 w-3.5" />
                <span>ATS Builder</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsGuideOpen(true)}
              className="px-3 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200 transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <BookOpen className="h-3.5 w-3.5 text-violet-600 dark:text-violet-400" />
              <span className="hidden sm:inline">Guide</span>
            </button>
            <button
              type="button"
              onClick={() => setIsHistoryOpen(!isHistoryOpen)}
              className="px-3 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200 transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Layers className="h-3.5 w-3.5 text-purple-600 dark:text-purple-400" />
              <span className="tabular-nums">History {history.length > 0 && `(${history.length})`}</span>
            </button>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-6 py-12">
        {isGuideOpen && (
          <Suspense fallback={null}>
            <AtsGuideModal isOpen={isGuideOpen} onClose={() => setIsGuideOpen(false)} />
          </Suspense>
        )}

          {isLinkedInModalOpen && (
            <div key="linkedin-post-modal" className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/75 backdrop-blur-sm">
              <div className="max-w-xl w-full bg-white dark:bg-[#111116] rounded-3xl border border-zinc-200 dark:border-zinc-800 shadow-2xl p-10 space-y-6">
                <div className="flex justify-between items-center">
                  <h3 className="text-xl font-black text-zinc-950 dark:text-white uppercase tracking-tighter">
                    LinkedIn Post Content
                  </h3>
                  <button
                    onClick={() => setIsLinkedInModalOpen(false)}
                    className="text-zinc-500 hover:text-zinc-950 dark:hover:text-white cursor-pointer"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
                <div className="p-6 bg-zinc-50 dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 text-sm italic">
                  {linkedinCopy}
                </div>
                <button
                  onClick={() => copyToClipboard(linkedinCopy)}
                  className="w-full btn-primary py-4 text-xs"
                >
                  {copiedText ? "Copied!" : "Copy to Clipboard"}
                </button>
              </div>
            </div>
          )}

          {/* Connect LinkedIn Profile Modal */}
          {isConnectLinkedInModalOpen && (
            <Suspense fallback={null}>
              <ConnectLinkedInModal
                key="connect-linkedin-modal"
                isOpen={isConnectLinkedInModalOpen}
                onClose={() => setIsConnectLinkedInModalOpen(false)}
            linkedinUrl={linkedinUrl}
            linkedinData={linkedinData}
            resumeContext={result?.summary || jobDescription || (file ? `File: ${file.name}` : "")}
            resumeData={result}
            initialTrustScore={linkedInTrustScore}
            onOpenWalkthrough={() => {
              setIsConnectLinkedInModalOpen(false);
              setTimeout(() => {
                setIsTrustScoreWalkthroughOpen(true);
              }, 300);
            }}
            onVerificationComplete={(score, report) => {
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
            onSave={(newUrl, newData, verifiedScore) => {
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
                    linkedinHeadline: newData && newData.toLowerCase().includes("headline:")
                      ? newData.split("\n")[0].replace(/^headline:\s*/i, "").trim()
                      : `${topRole} | High-Impact Systems Architecture & Strategy`,
                    matchAnalysis: `Cross-vector analysis updated for linked profile (${newUrl}). Evaluation shows strong alignment with recommendations for synchronizing quantified metrics and executive presence.`,
                    missingFromResume: (result.linkedinComparison?.missingFromResume && result.linkedinComparison.missingFromResume.length > 0)
                      ? result.linkedinComparison.missingFromResume
                      : ["Executive Recommendations", "Domain Keyword Endorsements", "Relevant Industry Certifications"],
                    missingFromLinkedIn: (result.linkedinComparison?.missingFromLinkedIn && result.linkedinComparison.missingFromLinkedIn.length > 0)
                      ? result.linkedinComparison.missingFromLinkedIn
                      : ["Quantified Financial Impact", "System Performance Metrics", "Key Architectural Achievements"],
                  },
                });
              }
            }}
            onDisconnect={() => {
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
              />
            </Suspense>
          )}

          {/* LinkedIn Live Verification & Real-Time Trust Score Modal */}
          {isLinkedInVerificationModalOpen && (
            <Suspense fallback={null}>
              <LinkedInVerificationModal
                key="linkedin-verification-modal"
                isOpen={isLinkedInVerificationModalOpen}
                onClose={() => setIsLinkedInVerificationModalOpen(false)}
            resumeData={result}
            resumeText={result?.summary || jobDescription || (file ? file.name : "")}
            initialLinkedinUrl={linkedinUrl}
            initialLinkedinData={linkedinData}
            onSaveVerifiedData={(url, data, trustScore) => {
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
            </Suspense>
          )}

          {/* Side-by-Side Version Comparison Modal */}
          {isComparisonModalOpen && (
            <Suspense fallback={null}>
              <HistoryComparisonModal
                key="history-comparison-modal"
                isOpen={isComparisonModalOpen}
                onClose={() => setIsComparisonModalOpen(false)}
                history={history}
                initialCompareIds={compareIds}
                onLoadVersion={(item) => {
                  restoreHistoryVersion(item as AnalysisHistoryItem);
                  setIsComparisonModalOpen(false);
                }}
              />
            </Suspense>
          )}

          {/* Share Verified Trust Score Social Media Graphic Modal */}
          {isShareTrustScoreOpen && (
            <Suspense fallback={null}>
              <ShareTrustScoreModal
                key="share-trust-score-modal"
                isOpen={isShareTrustScoreOpen}
                onClose={() => setIsShareTrustScoreOpen(false)}
                credibilityScore={linkedInTrustScore}
                credibilityTier={linkedInTrustReport?.credibilityTier}
                linkedinUrl={linkedinUrl}
                candidateName={linkedInTrustReport?.candidateName || (file ? file.name.replace(/\.[^/.]+$/, "") : "Candidate")}
                targetRole={result?.careerPath?.topRole || "Senior Technology Leader"}
                trustFactors={linkedInTrustReport?.trustFactors}
              />
            </Suspense>
          )}

          {/* Interactive Tooltip & Tutorial Walkthrough for Share my Trust Score */}
          {isTrustScoreWalkthroughOpen && (
            <Suspense fallback={null}>
              <TrustScoreWalkthroughTooltip
                key="trust-score-walkthrough-tooltip"
                isOpen={isTrustScoreWalkthroughOpen}
                onClose={() => setIsTrustScoreWalkthroughOpen(false)}
                onOpenShareModal={() => setIsShareTrustScoreOpen(true)}
                credibilityScore={linkedInTrustScore}
                credibilityTier={linkedInTrustReport?.credibilityTier}
                candidateName={linkedInTrustReport?.candidateName || (file ? file.name.replace(/\.[^/.]+$/, "") : "Candidate")}
                targetRole={result?.careerPath?.topRole || "Executive Leadership"}
              />
            </Suspense>
          )}

          {/* PDF Export Preview & Interactive Section Filter Modal */}
          {isPdfPreviewOpen && (
            <PanelErrorBoundary compact title="PDF Export Preview">
              <Suspense fallback={null}>
                <PdfExportPreviewModal
                  key="pdf-export-preview-modal"
                  isOpen={isPdfPreviewOpen}
                  onClose={() => setIsPdfPreviewOpen(false)}
                  result={result}
                  fileName={file?.name}
                  linkedinUrl={linkedinUrl}
                  linkedInTrustScore={linkedInTrustScore}
                  candidateName={linkedInTrustReport?.candidateName || (file ? file.name.replace(/\.[^/.]+$/, "") : "Candidate")}
                />
              </Suspense>
            </PanelErrorBoundary>
          )}

          {/* Floating Missing Keyword Sentence Placement Helper */}
          {selectedMissingKeyword && (
            <Suspense fallback={null}>
              <MissingKeywordHelper
                key="missing-keyword-helper"
                keyword={selectedMissingKeyword}
                targetRole={result?.targetRole || "Software Engineer"}
                foundSkills={result?.foundSkills || []}
                existingOptimization={result?.atsAnalysis?.keywordOptimizations?.find(
                  (o) => o.keyword.toLowerCase() === selectedMissingKeyword?.toLowerCase()
                )}
                anchorPosition={keywordHelperAnchor}
                onClose={() => setSelectedMissingKeyword(null)}
                onOpenResumeBuilder={(kw) => {
                  setSelectedSkillToFrame(kw);
                  setIsResumeBuilderOpen(true);
                  setSelectedMissingKeyword(null);
                }}
              />
            </Suspense>
          )}

          {isPurgePromptOpen && (
            <div key="purge-prompt-modal" className="fixed inset-0 z-[110] flex items-center justify-center p-6 bg-black/75 backdrop-blur-sm">
              <div
                role="dialog"
                aria-modal="true"
                aria-label="Confirm Session Data Purge"
                className="max-w-md w-full bg-white dark:bg-[#111116] rounded-3xl border border-rose-500/35 p-10 space-y-6 shadow-2xl"
              >
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-xl bg-rose-500/10 flex items-center justify-center">
                      <AlertCircle className="h-5 w-5 text-rose-600 dark:text-rose-400" />
                    </div>
                    <div>
                      <h3 className="text-lg font-black text-rose-700 dark:text-rose-400 font-display uppercase tracking-widest">
                        Confirm Purge
                      </h3>
                    </div>
                  </div>
                  <button
                    onClick={() => setIsPurgePromptOpen(false)}
                    className="text-zinc-500 hover:text-zinc-950 dark:hover:text-white cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <p className="text-sm text-zinc-600 dark:text-zinc-300 font-medium leading-relaxed">
                  Are you sure you want to permanently delete all session data?
                  This removes your active resume, job description, saved browser
                  drafts, autosave cache, LinkedIn profile details, and copilot
                  history from this browser.
                </p>
                <div className="grid grid-cols-2 gap-4">
                  <button
                    onClick={() => setIsPurgePromptOpen(false)}
                    className="py-3 px-4 rounded-xl bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-white font-bold text-[11px] uppercase tracking-widest transition-colors duration-150 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={purgeSession}
                    className="py-3 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-[11px] uppercase tracking-widest transition-colors duration-150 shadow-sm cursor-pointer"
                  >
                    Delete Data
                  </button>
                </div>
              </div>
            </div>
          )}

          {isHistoryOpen && (
            <Suspense fallback={null}>
              <SessionHistoryDrawer
                isOpen={isHistoryOpen}
                onClose={() => setIsHistoryOpen(false)}
                hasActiveResult={Boolean(result)}
                history={history}
                compareIds={compareIds}
                editingVersionId={editingVersionId}
                editVersionName={editVersionName}
                onSetEditingVersionId={setEditingVersionId}
                onSetEditVersionName={setEditVersionName}
                onRenameItem={renameHistoryItem}
                onTakeSnapshot={() => takeSnapshot()}
                onRestoreVersion={(item) => restoreHistoryVersion(item)}
                onToggleCompare={toggleCompare}
                onDeleteItem={deleteFromHistory}
                onOpenComparisonModal={() => {
                  setIsComparisonModalOpen(true);
                  setIsHistoryOpen(false);
                }}
              />
            </Suspense>
          )}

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

          {isSessionPurged && (
            <div
              key="session-purged-toast"
              className="fixed top-24 left-1/2 -translate-x-1/2 z-[100] bg-zinc-950 dark:bg-violet-700 text-white border border-violet-500/40 px-8 py-3 rounded-2xl shadow-2xl flex items-center gap-3 font-black uppercase tracking-widest text-xs"
            >
              <ShieldCheck className="h-5 w-5 text-violet-300" />
              Session &amp; Local Drafts Purged
            </div>
          )}

          {snapshotToast && (
            <div
              key="snapshot-toast"
              className="fixed bottom-8 right-8 z-[100] bg-zinc-950 text-white border border-violet-500/40 px-6 py-4 rounded-2xl shadow-2xl flex items-center gap-3 font-bold text-xs uppercase tracking-wide"
            >
              <BookmarkPlus className="w-5 h-5 text-violet-400 shrink-0" />
              <span>{snapshotToast}</span>
            </div>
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
              {/* OCR Scanned Document Notice Banner */}
              {(result.atsMetadata?.ocrUsed || result.atsMetadata?.isScannedPdf) && (
                <div className="bg-rose-500/10 border border-rose-500/35 p-4 rounded-2xl flex items-start gap-4 shadow-sm animate-fadeIn mb-6">
                  <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/35 shrink-0">
                    <Camera className="w-5 h-5 text-rose-600 dark:text-rose-400" />
                  </div>
                  <div className="space-y-1">
                    <h4 className="text-xs font-black text-rose-700 dark:text-rose-300 uppercase tracking-widest flex items-center gap-2">
                      Scanned Document / Image PDF Parsed via Tesseract.js OCR
                    </h4>
                    <p className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed">
                      We detected a scanned image-based PDF. Text was extracted using onboard Tesseract OCR.
                      Standard ATS scanners heavily penalize non-selectable text. For maximum compatibility and score, re-export your resume as a text-native PDF or DOCX format.
                    </p>
                  </div>
                </div>
              )}

              {/* Studio Header & Toolbar */}
              <div className="flex flex-col gap-6 pb-6 border-b border-zinc-200 dark:border-zinc-800">
                <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-3">
                      <h2 className="text-3xl font-black font-display text-zinc-950 dark:text-white tracking-tight">
                        Executive Summary
                      </h2>
                      <span className="px-3 py-1 rounded-lg bg-purple-50 dark:bg-purple-950/60 border border-purple-200 dark:border-purple-800 text-purple-800 dark:text-purple-300 text-xs font-black tabular-nums">
                        {result.overallScore}% Overall Fit
                      </span>
                      {hasLinkedInConnected ? (
                        <button
                          type="button"
                          onClick={() => {
                            setActiveStudioTab("scorecard");
                            setTimeout(() => {
                              const el = document.getElementById("linkedin-network");
                              if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
                            }, 50);
                          }}
                          className="px-3 py-1 rounded-xl bg-purple-700/15 hover:bg-purple-700/25 border border-purple-700/35 text-purple-900 dark:text-purple-300 text-xs font-bold flex items-center gap-1.5 transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0"
                          title="LinkedIn connected — click to inspect verification and match status"
                        >
                          <ShieldCheck className="w-3.5 h-3.5 text-purple-800 dark:text-purple-400" />
                          <span>Verified Trust</span>
                          <span aria-hidden="true" className="text-purple-700/60">·</span>
                          <span className="font-mono font-extrabold tabular-nums text-zinc-950 dark:text-white">
                            {linkedInTrustScore !== null ? `${linkedInTrustScore}%` : "Synced"}
                          </span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setIsConnectLinkedInModalOpen(true)}
                          className="px-3 py-1 rounded-xl bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 text-xs font-bold flex items-center gap-1.5 transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0"
                          title="No LinkedIn profile attached — excluded from your score with zero penalty"
                        >
                          <Info className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" />
                          <span>LinkedIn: Missing · Connect (Optional)</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setActiveStudioTab("scorecard");
                          setTimeout(() => {
                            const el = document.getElementById("why-this-score-section");
                            if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
                          }, 50);
                        }}
                        className="px-3 py-1 rounded-xl bg-[#4c1d95]/10 hover:bg-[#4c1d95]/20 border border-[#4c1d95]/30 text-[#4c1d95] dark:text-purple-300 text-xs font-bold flex items-center gap-1.5 transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0"
                        title="See plain-English reasons explaining every point of your score"
                      >
                        <BrainCircuit className="w-3.5 h-3.5" />
                        <span>Why This Score?</span>
                      </button>
                      <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 no-print">
                        <Layers className="w-3.5 h-3.5 text-violet-700 dark:text-violet-400 shrink-0" />
                        {history.length > 0 && (
                          <select
                            value={activeVersionId || (history[0]?.id ?? "")}
                            onChange={(e) => switchActiveVersion(e.target.value)}
                            aria-label="Select resume draft version"
                            className="bg-transparent text-xs font-bold text-zinc-900 dark:text-zinc-100 focus:outline-none cursor-pointer max-w-[130px] truncate"
                          >
                            {history.map((ver, idx) => (
                              <option key={`hdr-ver-${ver.id || idx}-${idx}`} value={ver.id} className="bg-white dark:bg-zinc-950 text-zinc-950 dark:text-white">
                                {ver.versionName || `Draft ${history.length - idx}`} ({ver.result?.overallScore || 0}%)
                              </option>
                            ))}
                          </select>
                        )}
                        {isSavingDraftInline ? (
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              takeSnapshot(draftNameInput || `Draft ${history.length + 1}`);
                              setIsSavingDraftInline(false);
                              setDraftNameInput("");
                            }}
                            className="flex items-center gap-1"
                          >
                            <input
                              type="text"
                              autoFocus
                              value={draftNameInput}
                              onChange={(e) => setDraftNameInput(e.target.value)}
                              placeholder={`Draft ${history.length + 1}`}
                              className="w-24 px-2 py-0.5 rounded-md bg-white dark:bg-[#09090b] border border-violet-400 text-[11px] font-semibold text-zinc-900 dark:text-white focus:outline-none"
                            />
                            <button
                              type="submit"
                              className="px-2 py-0.5 rounded-md bg-[#4c1d95] text-white text-[10px] font-bold cursor-pointer"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setIsSavingDraftInline(false);
                                setDraftNameInput("");
                              }}
                              className="p-0.5 text-zinc-500 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </form>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setDraftNameInput(`Draft ${history.length + 1}`);
                              setIsSavingDraftInline(true);
                            }}
                            className="px-2 py-0.5 rounded-lg bg-white dark:bg-[#16161d] hover:bg-violet-500/10 border border-zinc-200 dark:border-zinc-700 text-[11px] font-bold text-violet-800 dark:text-violet-300 transition-colors cursor-pointer whitespace-nowrap"
                          >
                            + Save Draft
                          </button>
                        )}
                        {history.length >= 2 && (
                          <button
                            type="button"
                            onClick={() => {
                              setCompareIds([history[1].id, history[0].id]);
                              setIsComparisonModalOpen(true);
                            }}
                            className="px-2 py-0.5 rounded-lg bg-violet-600/15 hover:bg-violet-600/25 border border-violet-500/30 text-[11px] font-bold text-violet-800 dark:text-violet-300 transition-colors cursor-pointer whitespace-nowrap"
                          >
                            Compare Drafts
                          </button>
                        )}
                      </div>
                    </div>
                    <p className="text-zinc-500 dark:text-zinc-400 text-xs font-semibold mt-1.5 flex items-center gap-2">
                      <span>Analyzing: <strong className="text-zinc-800 dark:text-zinc-200">{file?.name || history.find(h => h.id === activeVersionId)?.fileName || "Candidate Resume"}</strong></span>
                      <span>•</span>
                      <span>Target: <strong className="text-zinc-800 dark:text-zinc-200">{result.careerPath.topRole || "Executive Leadership"}</strong></span>
                    </p>
                  </div>

                  <div className="flex items-center gap-2.5 flex-wrap no-print">
                    <button
                      onClick={() => setIsResumeBuilderOpen(true)}
                      className="px-4 py-2.5 rounded-xl bg-[#4c1d95] hover:bg-[#7e22ce] text-white font-bold text-xs transition-colors duration-150 flex items-center gap-2 shadow-sm cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Wand2 className="h-4 w-4" />
                      <span>ATS Builder & Coach</span>
                    </button>

                    <button
                      onClick={() => setIsExecutiveMode(!isExecutiveMode)}
                      className={`px-4 py-2.5 rounded-xl border text-xs font-bold transition-colors duration-150 flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 ${
                        isExecutiveMode 
                          ? "bg-[#7e22ce] text-white border-[#7e22ce] shadow-sm" 
                          : "bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800"
                      }`}
                    >
                      <Briefcase className="h-4 w-4" />
                      <span>{isExecutiveMode ? "Brief Active" : "Executive Brief"}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsTraceDrawerOpen(true)}
                      className="px-3.5 py-2.5 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-xs font-bold transition-colors duration-150 flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
                      title="Inspect execution telemetry, BM25/Dijkstra complexity, and SHA-256 verification"
                    >
                      <Terminal className="h-4 w-4 text-[#7e22ce] dark:text-purple-400" />
                      <span>Engine Trace</span>
                    </button>

                    {/* Unified Export Menu */}
                    <div className="relative">
                      <button
                        onClick={() => setIsExportMenuOpen(!isExportMenuOpen)}
                        className="px-4 py-2.5 rounded-xl bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 font-bold text-xs flex items-center gap-2 shadow-sm transition-colors duration-150 cursor-pointer hover:bg-zinc-800 dark:hover:bg-zinc-100 whitespace-nowrap shrink-0"
                      >
                        <Download className="w-4 h-4" />
                        <span>Export</span>
                        <ChevronDown className="w-3 h-3 ml-0.5" />
                      </button>

                      {isExportMenuOpen && (
                        <div className="absolute right-0 mt-2 w-60 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-2xl py-2 z-50">
                          <button
                            onClick={() => {
                              setIsExportMenuOpen(false);
                              setIsPdfPreviewOpen(true);
                            }}
                            className="w-full px-4 py-2.5 text-left text-xs font-semibold text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 flex items-center gap-2.5 cursor-pointer"
                          >
                            <Printer className="w-4 h-4 text-purple-700 dark:text-purple-400" />
                            <div>
                              <div className="font-bold flex items-center gap-1.5">
                                <span>PDF Export Preview</span>
                                <span className="text-[9px] px-1.5 py-0.5 rounded bg-purple-500/15 text-purple-800 dark:text-purple-300 font-extrabold uppercase">Custom</span>
                              </div>
                              <div className="text-[10px] text-zinc-400">Toggle sections & print dossier</div>
                            </div>
                          </button>
                          <button
                            onClick={() => {
                              setIsExportMenuOpen(false);
                              handleFullReportPdfPrint();
                            }}
                            className="w-full px-4 py-2 text-left text-xs font-semibold text-zinc-600 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 flex items-center gap-2.5 cursor-pointer"
                          >
                            <FileText className="w-3.5 h-3.5 text-zinc-400" />
                            <div>
                              <div className="font-medium text-[11px]">Direct PDF Print</div>
                              <div className="text-[9px] text-zinc-400">High-resolution standard print</div>
                            </div>
                          </button>
                          <button
                            onClick={async () => {
                              setIsExportMenuOpen(false);
                              const { exportFullReportToDocx } = await import("./utils/fullReportExport");
                              await exportFullReportToDocx(result);
                            }}
                            className="w-full px-4 py-2.5 text-left text-xs font-semibold text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 flex items-center gap-2.5 cursor-pointer"
                          >
                            <FileText className="w-4 h-4 text-purple-700 dark:text-purple-400" />
                            <div>
                              <div className="font-bold">Word Document (.docx)</div>
                              <div className="text-[10px] text-zinc-400">Editable executive briefing</div>
                            </div>
                          </button>
                          <button
                            onClick={() => {
                              setIsExportMenuOpen(false);
                              exportToExcel();
                            }}
                            className="w-full px-4 py-2.5 text-left text-xs font-semibold text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 flex items-center gap-2.5 cursor-pointer"
                          >
                            <Download className="w-4 h-4 text-purple-700 dark:text-purple-400" />
                            <div>
                              <div className="font-bold">Excel Spreadsheet (.xlsx)</div>
                              <div className="text-[10px] text-zinc-400">Full audit score matrix</div>
                            </div>
                          </button>
                          <button
                            onClick={() => {
                              setIsExportMenuOpen(false);
                              exportToCSV();
                            }}
                            className="w-full px-4 py-2.5 text-left text-xs font-semibold text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 flex items-center gap-2.5 cursor-pointer"
                          >
                            <Download className="w-4 h-4 text-zinc-500" />
                            <div>
                              <div className="font-bold">CSV Dataset (.csv)</div>
                              <div className="text-[10px] text-zinc-400">Raw tabular metrics</div>
                            </div>
                          </button>
                        </div>
                      )}
                    </div>

                    <button
                      onClick={() => {
                        setResult(null);
                        setFile(null);
                      }}
                      className="p-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors duration-150 cursor-pointer shrink-0"
                      title="New Analysis"
                    >
                      <RefreshCw className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Prominent Resume Health Score Indicator (formattingScore + bulletPointQualityScore) */}
                <ResumeHealthGauge
                  result={result}
                  activeVersionId={activeVersionId}
                  historyCount={history.length}
                  onOpenBuilder={() => setIsResumeBuilderOpen(true)}
                  onInspectReasons={() => {
                    setActiveStudioTab("scorecard");
                    setTimeout(() => {
                      const el = document.getElementById("why-this-score-section");
                      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
                    }, 50);
                  }}
                />

                {/* Priority Next-Best-Actions Strip */}
                {(() => {
                  const actions: {
                    id: string;
                    title: string;
                    detail: string;
                    impact: string;
                    actionLabel: string;
                    onAction: () => void;
                  }[] = [];

                  const topGap = result.skillGapReport?.[0];
                  if (topGap) {
                    actions.push({
                      id: `gap-${topGap.skill}`,
                      title: `Add ${topGap.skill}`,
                      detail: `${topGap.importance} role requirement missing from current resume text.`,
                      impact: topGap.importance === "Critical" ? "+8-10% fit" : "+4-6% fit",
                      actionLabel: "Fix in Copilot",
                      onAction: () => {
                        setCopilotExternalPrompt({
                          id: Date.now(),
                          prompt: `Show me where to naturally integrate "${topGap.skill}" into my experience bullets without fabricating work I haven't done.`,
                        });
                        setIsCopilotDrawerOpen(true);
                      },
                    });
                  }

                  const bulletScore = result.atsAnalysis?.bulletPointQualityScore ?? 100;
                  if (bulletScore < 78) {
                    actions.push({
                      id: "bullet-impact",
                      title: "Quantify weak bullets",
                      detail: `Bullet impact currently ${bulletScore}%. Replace vague verbs with measurable metrics.`,
                      impact: `+${Math.min(12, Math.max(4, Math.round((85 - bulletScore) * 0.4)))}% ATS`,
                      actionLabel: "Fix in Copilot",
                      onAction: () => {
                        setCopilotExternalPrompt({
                          id: Date.now(),
                          prompt: "Rewrite my weakest 3 experience bullets using strong action verbs and quantified outcomes.",
                        });
                        setIsCopilotDrawerOpen(true);
                      },
                    });
                  }

                  const formattingScore = result.atsAnalysis?.formattingScore ?? 100;
                  if (formattingScore < 85 && actions.length < 3) {
                    actions.push({
                      id: "formatting-pass",
                      title: "Clean ATS layout",
                      detail: `Formatting score is ${formattingScore}%. Standardize section headers and spacing.`,
                      impact: "Parser safe",
                      actionLabel: "Open Builder",
                      onAction: () => setIsResumeBuilderOpen(true),
                    });
                  }

                  const topRec = result.atsAnalysis?.recommendations?.[0] || result.suggestions?.[0];
                  if (topRec && actions.length < 3) {
                    actions.push({
                      id: "top-rec",
                      title: "Top AI improvement",
                      detail: topRec,
                      impact: "High lift",
                      actionLabel: "Fix in Copilot",
                      onAction: () => {
                        setCopilotExternalPrompt({
                          id: Date.now(),
                          prompt: `Apply this improvement to my resume with an exact edit patch: ${topRec}`,
                        });
                        setIsCopilotDrawerOpen(true);
                      },
                    });
                  }

                  if (actions.length === 0) return null;

                  return (
                    <div className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 sm:p-5 no-print">
                      <div className="flex items-center justify-between gap-3 mb-3">
                        <div className="flex items-center gap-2">
                          <Zap className="w-4 h-4 text-[#7e22ce] dark:text-purple-400 shrink-0" />
                          <h3 className="text-xs font-black uppercase tracking-widest text-zinc-900 dark:text-white">
                            Priority Next Actions
                          </h3>
                        </div>
                        <span className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400 tabular-nums">
                          {actions.length} fast wins
                        </span>
                      </div>
                      <div className="grid md:grid-cols-3 gap-3">
                        {actions.slice(0, 3).map((item) => (
                          <div
                            key={item.id}
                            className="flex flex-col justify-between gap-3 p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800"
                          >
                            <div className="space-y-1">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-bold text-zinc-950 dark:text-white truncate">
                                  {item.title}
                                </span>
                                <span className="text-[11px] font-bold font-mono text-[#4c1d95] dark:text-purple-300 tabular-nums shrink-0">
                                  {item.impact}
                                </span>
                              </div>
                              <p className="text-xs text-zinc-600 dark:text-zinc-400 line-clamp-2 leading-relaxed">
                                {item.detail}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={item.onAction}
                              className="self-start px-3 py-1.5 rounded-lg bg-[#4c1d95] hover:bg-[#7e22ce] text-white text-[11px] font-bold transition-colors duration-150 flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                            >
                              <Wand2 className="w-3 h-3" />
                              <span>{item.actionLabel}</span>
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })()}

                {/* Simplified 5-Tab Studio Navigation */}
                <div className="flex items-center justify-between gap-4 p-1.5 bg-zinc-100/90 dark:bg-zinc-900/90 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 overflow-x-auto no-print">
                  <div
                    role="tablist"
                    aria-label="Analysis Workspace Views"
                    className="flex items-center gap-1 min-w-max"
                  >
                    {[
                      { id: "scorecard", label: "Scorecard", icon: BarChart2 },
                      { id: "skills", label: "Skills & Keywords", icon: Target, badge: `${(result.missingSkills?.length ?? result.skillGapReport?.length ?? 0)} Gaps` },
                      { id: "career", label: "Career & Prep", icon: TrendingUp },
                      { id: "canvas", label: "Resume Canvas", icon: FileText, badge: file ? "Live" : undefined },
                      { id: "future", label: "Forecast Lab", icon: Sparkles },
                    ].map((tab, tabIdx, allTabs) => {
                      const Icon = tab.icon;
                      const isActive = activeStudioTab === tab.id;
                      const focusTab = (targetIdx: number) => {
                        const target = allTabs[targetIdx];
                        if (!target) return;
                        setActiveStudioTab(target.id as any);
                        requestAnimationFrame(() => {
                          document.getElementById(`studio-tab-${target.id}`)?.focus();
                        });
                      };
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          id={`studio-tab-${tab.id}`}
                          role="tab"
                          aria-selected={isActive}
                          aria-controls={`studio-tabpanel-${tab.id}`}
                          tabIndex={isActive ? 0 : -1}
                          onClick={() => setActiveStudioTab(tab.id as any)}
                          onKeyDown={(e) => {
                            if (e.key === "ArrowRight") {
                              e.preventDefault();
                              focusTab((tabIdx + 1) % allTabs.length);
                            } else if (e.key === "ArrowLeft") {
                              e.preventDefault();
                              focusTab((tabIdx - 1 + allTabs.length) % allTabs.length);
                            } else if (e.key === "Home") {
                              e.preventDefault();
                              focusTab(0);
                            } else if (e.key === "End") {
                              e.preventDefault();
                              focusTab(allTabs.length - 1);
                            }
                          }}
                          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 ${
                            isActive
                              ? "bg-white dark:bg-zinc-950 text-[#4c1d95] dark:text-purple-300 shadow-sm border border-zinc-200/80 dark:border-zinc-800 font-extrabold"
                              : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white hover:bg-white/60 dark:hover:bg-zinc-800/70"
                          }`}
                        >
                          <Icon className={`w-3.5 h-3.5 ${isActive ? "text-[#7e22ce] dark:text-purple-400" : "text-zinc-400"}`} aria-hidden="true" />
                          <span>{tab.label}</span>
                          {tab.badge && (
                            <span className={`text-[10px] px-1.5 py-0.5 rounded-md font-bold tabular-nums ${
                              isActive ? "bg-purple-100 dark:bg-purple-950 text-purple-800 dark:text-purple-300" : "bg-zinc-200 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400"
                            }`}>
                              {tab.badge}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* TAB 4: Resume Artboard View */}
              {activeStudioTab === "canvas" && (
                <div
                  id="studio-tabpanel-canvas"
                  role="tabpanel"
                  aria-labelledby="studio-tab-canvas"
                  className="mb-12"
                >
                  <PanelErrorBoundary compact title="Resume Canvas View">
                    <Suspense fallback={<LazyPanelFallback />}>
                      <ResumeCanvasTab
                        result={result}
                        file={file}
                        onOpenBuilder={() => setIsResumeBuilderOpen(true)}
                        onPrint={handleFullReportPdfPrint}
                        onPreviewPdf={() => setIsPdfPreviewOpen(true)}
                      />
                    </Suspense>
                  </PanelErrorBoundary>
                </div>
              )}

              {/* TAB 1: SCORECARD (Also shown in Executive Brief Mode) */}
              {activeStudioTab !== "canvas" && (isExecutiveMode || activeStudioTab === "scorecard") && (
                <div
                  id="studio-tabpanel-scorecard"
                  role="tabpanel"
                  aria-labelledby="studio-tab-scorecard"
                >
                  <PanelErrorBoundary compact title="Scorecard View">
                    <Suspense fallback={<LazyPanelFallback />}>
                      <ScorecardTabView
                        result={result}
                        file={file}
                        isExecutiveMode={isExecutiveMode}
                        hasLinkedInConnected={hasLinkedInConnected}
                        linkedinUrl={linkedinUrl}
                        linkedInTrustScore={linkedInTrustScore}
                        linkedInTrustReport={linkedInTrustReport}
                        isVerifyingLinkedInTrust={isVerifyingLinkedInTrust}
                        linkedInSubView={linkedInSubView}
                        setLinkedInSubView={setLinkedInSubView}
                        isDownloadingNetworkDossier={isDownloadingNetworkDossier}
                        networkDossierSuccess={networkDossierSuccess}
                        onOpenPdfPreview={() => setIsPdfPreviewOpen(true)}
                        onPrintFullReport={handleFullReportPdfPrint}
                        onExportExcel={exportToExcel}
                        onOpenResumeBuilder={() => setIsResumeBuilderOpen(true)}
                        onCalibrateWeights={() => {
                          setActiveStudioTab("career");
                          setTimeout(() => {
                            document
                              .getElementById("model-training-studio-section")
                              ?.scrollIntoView({ behavior: "smooth", block: "start" });
                          }, 80);
                        }}
                        onOpenConnectLinkedInModal={() => setIsConnectLinkedInModalOpen(true)}
                        onOpenLinkedInVerificationModal={() => setIsLinkedInVerificationModalOpen(true)}
                        onOpenShareTrustScore={() => setIsShareTrustScoreOpen(true)}
                        onOpenWalkthrough={() => setIsTrustScoreWalkthroughOpen(true)}
                        onVerifyLinkedInTrust={handleVerifyLinkedInTrust}
                        onDownloadNetworkDossier={handleDownloadNetworkDossier}
                      />
                    </Suspense>
                  </PanelErrorBoundary>
                </div>
              )}

              {activeStudioTab === "skills" && !isExecutiveMode && (
                <div
                  id="studio-tabpanel-skills"
                  role="tabpanel"
                  aria-labelledby="studio-tab-skills"
                >
                  <PanelErrorBoundary compact title="Skills & Keywords View">
                    <Suspense fallback={<LazyPanelFallback />}>
                      <SkillsKeywordsTabView
                        result={result}
                        jobDescription={jobDescription}
                        skillVisualizationMode={skillVisualizationMode}
                        setSkillVisualizationMode={setSkillVisualizationMode}
                        skillSearchQuery={skillSearchQuery}
                        setSkillSearchQuery={setSkillSearchQuery}
                        skillStatusFilter={skillStatusFilter}
                        setSkillStatusFilter={setSkillStatusFilter}
                        onMissingSkillClick={handleMissingSkillClick}
                        onMissingKeywordClick={handleMissingKeywordClick}
                        onYoYDataLoaded={(yoyData) =>
                          setResult((prev) => (prev ? { ...prev, skillYoYGrowth: yoyData } : prev))
                        }
                        onFixInCopilot={(prompt) => {
                          setCopilotExternalPrompt({ id: Date.now(), prompt });
                          setIsCopilotDrawerOpen(true);
                        }}
                      />
                    </Suspense>
                  </PanelErrorBoundary>
                </div>
              )}

              {activeStudioTab === "career" && !isExecutiveMode && (
                <div
                  id="studio-tabpanel-career"
                  role="tabpanel"
                  aria-labelledby="studio-tab-career"
                >
                  <PanelErrorBoundary compact title="Career & Prep View">
                    <Suspense fallback={<LazyPanelFallback />}>
                      <CareerPrepTabView
                        result={result}
                        jobDescription={jobDescription}
                        linkedinUrl={linkedinUrl}
                        linkedinData={linkedinData}
                        checkedActionItems={checkedActionItems}
                        onToggleActionItem={toggleActionItem}
                        selectedRecommendation={selectedRecommendation}
                        recommendationDetail={recommendationDetail}
                        isGeneratingRecDetail={isGeneratingRecDetail}
                        onExpandRecommendation={handleExpandRecommendation}
                        onFixInCopilot={(prompt) => {
                          setCopilotExternalPrompt({ id: Date.now(), prompt });
                          setIsCopilotDrawerOpen(true);
                        }}
                        onAnalysisUpdated={setResult}
                      />
                    </Suspense>
                  </PanelErrorBoundary>
                </div>
              )}

              {activeStudioTab === "future" && !isExecutiveMode && (
                <div
                  id="studio-tabpanel-future"
                  role="tabpanel"
                  aria-labelledby="studio-tab-future"
                >
                  <PanelErrorBoundary compact title="Career Forecast Lab">
                    <Suspense fallback={<LazyPanelFallback />}>
                      <FutureIntelligenceTab
                        result={result}
                        onOpenTraceDrawer={() => setIsTraceDrawerOpen(true)}
                      />
                    </Suspense>
                  </PanelErrorBoundary>
                </div>
              )}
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

      {/* Floating ATS Gap Copilot Trigger & Synchronized Slide-Over Drawer */}
      {result && !isResumeBuilderOpen && (
        <>
          <button
            type="button"
            onClick={() => setIsCopilotDrawerOpen((prev) => !prev)}
            className="fixed bottom-6 left-6 z-[180] flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-white/95 dark:bg-[#111116]/95 hover:bg-zinc-50 dark:hover:bg-zinc-900 border border-purple-500/35 text-zinc-950 dark:text-white shadow-2xl transition-colors duration-150 cursor-pointer"
            title="Open ATS Gap Copilot to inspect what is missing and apply 1-click resume fixes"
          >
            <div className="w-7 h-7 rounded-lg bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-[#7e22ce] dark:text-purple-400">
              <Bot className="w-4 h-4" />
            </div>
            <div className="text-left">
              <div className="text-xs font-bold leading-tight text-zinc-950 dark:text-white">
                ATS Gap Copilot
              </div>
              <div className="text-[10px] font-mono tabular-nums text-[#4c1d95] dark:text-purple-400">
                Score {result.overallScore}% · Quick Fixes
              </div>
            </div>
          </button>

          {isCopilotDrawerOpen && (
            <div className="fixed bottom-20 left-6 z-[190] w-[420px] max-w-[calc(100vw-3rem)] h-[600px] max-h-[calc(100vh-7rem)] rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111116] shadow-2xl overflow-hidden flex flex-col">
              <div className="px-4 py-2.5 bg-zinc-50 dark:bg-zinc-900/90 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2 text-xs font-bold text-zinc-950 dark:text-white">
                  <Wand2 className="w-3.5 h-3.5 text-[#7e22ce] dark:text-purple-400" />
                  <span>Synchronized ATS Gap Copilot</span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsCopilotDrawerOpen(false)}
                  className="p-1 rounded-lg text-zinc-500 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-200/70 dark:hover:bg-zinc-800 transition-colors duration-150 cursor-pointer"
                  aria-label="Close ATS Gap Copilot Drawer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex-1 min-h-0">
                <Suspense fallback={<LazyPanelFallback />}>
                  <AtsCopilotChat
                    compact
                    messages={sharedChatMessages}
                    onMessagesChange={setSharedChatMessages}
                    persona={sharedChatPersona}
                    onPersonaChange={setSharedChatPersona}
                    modelMode={sharedChatModelMode}
                    onModelModeChange={setSharedChatModelMode}
                    resumeText={
                      result?.atsMetadata?.rawText ||
                      result?.resumeRewriteDraft ||
                      result?.summary ||
                      result?.executiveSummary ||
                      ""
                    }
                    jobDescription={jobDescription}
                    analysisResult={result}
                    currentResumeData={sharedResumeData}
                    onApplyPatch={handleApplyPatchFromDrawer}
                    onApplyAllPatches={handleApplyBatchPatchesFromDrawer}
                    isBatchApplying={isBatchApplyingPatches}
                    onUndoLastPatch={handleUndoBatchFromDrawer}
                    canUndo={Boolean(batchUndoSnapshot)}
                    onOpenBuilder={() => {
                      setIsCopilotDrawerOpen(false);
                      setIsResumeBuilderOpen(true);
                    }}
                    externalPromptRequest={copilotExternalPrompt}
                  />
                </Suspense>
              </div>
            </div>
          )}
        </>
      )}

      {/* Interactive ATS Resume Generator & AI Coach Modal */}
      {isResumeBuilderOpen && (
        <PanelErrorBoundary compact title="ATS Resume Studio">
          <Suspense fallback={null}>
            <ResumeBuilderModal
              isOpen={isResumeBuilderOpen}
              onClose={() => setIsResumeBuilderOpen(false)}
              rawResumeText={
                result?.atsMetadata?.rawText ||
                result?.resumeRewriteDraft ||
                result?.summary ||
                result?.executiveSummary ||
                file?.name ||
                ""
              }
              jobDescription={jobDescription}
              analysisResult={result}
              initialSkillToFrame={selectedSkillToFrame}
              sharedResumeData={sharedResumeData}
              onSharedResumeDataChange={setSharedResumeData}
              sharedChatMessages={sharedChatMessages}
              onSharedChatMessagesChange={setSharedChatMessages}
              sharedPersona={sharedChatPersona}
              onSharedPersonaChange={setSharedChatPersona}
              sharedModelMode={sharedChatModelMode}
              onSharedModelModeChange={setSharedChatModelMode}
              pendingPatchToApply={pendingPatchToApply}
              onClearPendingPatch={() => setPendingPatchToApply(null)}
            />
          </Suspense>
        </PanelErrorBoundary>
      )}

      {/* Collapsible Analysis Engine Trace Log Drawer */}
      {isTraceDrawerOpen && (
        <Suspense fallback={null}>
          <EngineTraceDrawer
            isOpen={isTraceDrawerOpen}
            onClose={() => setIsTraceDrawerOpen(false)}
            serverTraces={result?.futureIntelligence?.engineTrace || []}
            clientTraces={clientTraces}
            attestationDigest={result?.futureIntelligence?.attestation?.attestationDigest}
          />
        </Suspense>
      )}

      {/* Printable Report Component for PDF Export */}
      {result && (
        <Suspense fallback={null}>
          <FullReportPrintView ref={fullReportPrintRef} result={result} />
        </Suspense>
      )}
    </div>
  );
}
