import React, { useState, useEffect, useRef } from "react";
import {
  X,
  Download,
  FileText,
  Edit3,
  Eye,
  RefreshCcw,
  ChevronDown,
  ChevronUp,
  Check,
  FileCheck,
  Wand2,
  RotateCcw,
  Flame,
  CheckCircle2,
  Layers,
} from "lucide-react";
import { useReactToPrint } from "react-to-print";
import type { AtsResumeData } from "../utils/docxExport";
import type { AtsBuilderTemplateStyle } from "../utils/pdfExport";
import { applyPatchToSnapshot } from "../utils/resumePatch";
import { apiFetchWithTimeout } from "../utils/apiError";
import { useAtsScoreEngine } from "../hooks/useAtsScoreEngine";
import { AtsCopilotChat } from "./AtsCopilotChat";
import {
  ResumeBuilderExportTab,
  ResumeBuilderHtmlPreviewTab,
  ResumeBuilderPdfPreviewTab,
} from "./ResumeBuilderPreviewPane";
import {
  ResumeBuilderHeatmapTab,
  ResumeBuilderSectionEditorTab,
} from "./ResumeBuilderEditorAndHeatmap";
import {
  AtsChatMessage,
  AtsChatModelMode,
  AtsChatPersona,
  AtsResumePatch,
} from "../types";

interface ResumeBuilderModalProps {
  isOpen: boolean;
  onClose: () => void;
  rawResumeText: string;
  jobDescription: string;
  analysisResult: any;
  initialSkillToFrame?: string | null;
  sharedResumeData?: AtsResumeData | null;
  onSharedResumeDataChange?: React.Dispatch<React.SetStateAction<AtsResumeData | null>>;
  sharedChatMessages?: AtsChatMessage[];
  onSharedChatMessagesChange?: React.Dispatch<React.SetStateAction<AtsChatMessage[]>>;
  sharedPersona?: AtsChatPersona;
  onSharedPersonaChange?: (p: AtsChatPersona) => void;
  sharedModelMode?: AtsChatModelMode;
  onSharedModelModeChange?: (m: AtsChatModelMode) => void;
  pendingPatchToApply?: { patch: AtsResumePatch; messageId: string } | null;
  onClearPendingPatch?: () => void;
}

export { applyPatchToSnapshot };

export const ResumeBuilderModal: React.FC<ResumeBuilderModalProps> = ({
  isOpen,
  onClose,
  rawResumeText,
  jobDescription,
  analysisResult,
  initialSkillToFrame,
  sharedResumeData,
  onSharedResumeDataChange,
  sharedChatMessages,
  onSharedChatMessagesChange,
  sharedPersona,
  onSharedPersonaChange,
  sharedModelMode,
  onSharedModelModeChange,
  pendingPatchToApply,
  onClearPendingPatch,
}) => {
  // Support both controlled shared state (synced with App.tsx) and standalone local state
  const [localResumeData, setLocalResumeData] = useState<AtsResumeData | null>(null);
  const resumeData = sharedResumeData !== undefined ? sharedResumeData : localResumeData;
  const setResumeData = onSharedResumeDataChange || setLocalResumeData;

  const [localChatMessages, setLocalChatMessages] = useState<AtsChatMessage[]>([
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
  ]);
  const chatMessages = sharedChatMessages !== undefined ? sharedChatMessages : localChatMessages;
  const setChatMessages = onSharedChatMessagesChange || setLocalChatMessages;

  const [localPersona, setLocalPersona] = useState<AtsChatPersona>("scanner");
  const persona = sharedPersona !== undefined ? sharedPersona : localPersona;
  const setPersona = onSharedPersonaChange || setLocalPersona;

  const [localModelMode, setLocalModelMode] = useState<AtsChatModelMode>("auto");
  const modelMode = sharedModelMode !== undefined ? sharedModelMode : localModelMode;
  const setModelMode = onSharedModelModeChange || setLocalModelMode;

  const [activeTab, setActiveTab] = useState<"pdf" | "heatmap" | "preview" | "editor" | "export">("pdf");
  const [templateStyle, setTemplateStyle] = useState<AtsBuilderTemplateStyle>("classic-executive");
  const [isGeneratingInitial, setIsGeneratingInitial] = useState(false);

  // Undo history & toast notifications
  const [undoStack, setUndoStack] = useState<AtsResumeData[]>([]);
  const [appliedNotification, setAppliedNotification] = useState<string | null>(null);
  const [externalPromptRequest, setExternalPromptRequest] = useState<{
    id: number;
    prompt: string;
  } | null>(null);

  // Real-Time ATS Analyzer Engine Hook
  const atsEngine = useAtsScoreEngine({
    resumeData,
    jobDescription,
    initialScore: analysisResult?.overallScore || 75,
    initialKeywordsMissing: analysisResult?.atsAnalysis?.jobKeywordsMissing || [],
    initialKeywordsFound: analysisResult?.atsAnalysis?.jobKeywordsFound || [],
  });

  const activeScore = atsEngine.liveScore;
  const baselineScore = analysisResult?.overallScore || 75;
  const scoreDelta = activeScore - baselineScore;

  // Real-Time PDF Previewer State
  const [pdfBlobUrl, setPdfBlobUrl] = useState<string | null>(null);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [pdfZoom, setPdfZoom] = useState<number>(100);
  const [pdfViewType, setPdfViewType] = useState<"native" | "stage">("native");
  const [vectorNumPages, setVectorNumPages] = useState<number>(1);
  const [vectorRenderError, setVectorRenderError] = useState<boolean>(false);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);

  // Immediate DOCX Download State
  const [isDownloadingDocx, setIsDownloadingDocx] = useState(false);
  const [docxDownloaded, setDocxDownloaded] = useState(false);

  // Specific Bullet Metric Improver Drawer
  const [isBulletImproverOpen, setIsBulletImproverOpen] = useState(false);
  const [selectedExpKey, setSelectedExpKey] = useState<string>("");
  const [isImprovingBullet, setIsImprovingBullet] = useState(false);
  const [bulletImprovementResult, setBulletImprovementResult] = useState<{
    improvedBullet: string;
    variations: string[];
    metricsAdded: string[];
    explanation: string;
  } | null>(null);

  const printPreviewRef = useRef<HTMLDivElement>(null);
  const pdfBlobUrlRef = useRef<string | null>(null);
  const toastTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const handlePdfPrint = useReactToPrint({
    contentRef: printPreviewRef,
  });

  const triggerToast = (msg: string) => {
    setAppliedNotification(msg);
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    toastTimeoutRef.current = setTimeout(() => setAppliedNotification(null), 3200);
  };

  useEffect(() => {
    return () => {
      if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
      if (pdfBlobUrlRef.current) {
        URL.revokeObjectURL(pdfBlobUrlRef.current);
        pdfBlobUrlRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  // Real-time PDF Blob generation whenever resumeData or templateStyle changes
  useEffect(() => {
    if (!resumeData) return;
    let isMounted = true;
    const timer = setTimeout(async () => {
      try {
        setIsGeneratingPdf(true);
        const { generateAtsResumePdfBlob } = await import("../utils/pdfExport");
        const blob = await generateAtsResumePdfBlob(resumeData, templateStyle);
        const url = URL.createObjectURL(blob);
        if (isMounted) {
          setVectorRenderError(false);
          setPdfBlobUrl((prev) => {
            if (prev) URL.revokeObjectURL(prev);
            pdfBlobUrlRef.current = url;
            return url;
          });
        } else {
          URL.revokeObjectURL(url);
        }
      } catch (err) {
        console.warn("Real-time PDF compilation error:", err);
      } finally {
        if (isMounted) setIsGeneratingPdf(false);
      }
    }, 320);

    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, [resumeData, templateStyle]);

  // Default selected bullet
  useEffect(() => {
    if (resumeData?.experience && resumeData.experience.length > 0 && !selectedExpKey) {
      const firstExp = resumeData.experience[0];
      if (firstExp.bulletPoints && firstExp.bulletPoints.length > 0) {
        setSelectedExpKey(`${firstExp.id || "exp_0"}:0`);
      }
    }
  }, [resumeData, selectedExpKey]);

  const lastFramedSkillRef = useRef<string | null>(null);

  useEffect(() => {
    if (isOpen && !resumeData && !isGeneratingInitial) {
      generateInitialAtsResume();
    }
  }, [isOpen]);

  // Auto-trigger skill framing if initialSkillToFrame is passed
  useEffect(() => {
    if (isOpen && initialSkillToFrame && lastFramedSkillRef.current !== initialSkillToFrame) {
      lastFramedSkillRef.current = initialSkillToFrame;
      setExternalPromptRequest({
        id: Date.now(),
        prompt: `How can I naturally add the missing skill "${initialSkillToFrame}" to my resume for this ${
          analysisResult?.careerPath?.topRole || analysisResult?.targetRole || "target"
        } role? Give me a short diagnosis and a 1-click patch.`,
      });
    }
  }, [isOpen, initialSkillToFrame, analysisResult]);

  // Handle pending patch triggered from global Copilot Drawer
  useEffect(() => {
    if (isOpen && pendingPatchToApply && resumeData) {
      handleApplyChatPatch(pendingPatchToApply.patch, pendingPatchToApply.messageId);
      onClearPendingPatch?.();
    }
  }, [isOpen, pendingPatchToApply, resumeData]);

  const generateInitialAtsResume = async () => {
    setIsGeneratingInitial(true);
    try {
      const res = await apiFetchWithTimeout("/api/generate-ats-resume", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        timeoutMs: 45_000,
        body: JSON.stringify({
          resumeText: rawResumeText,
          jobDescription,
          analysisResult,
        }),
      });
      const data = await res.json();
      if (res.ok && data.name) {
        setResumeData(data);
      } else {
        const fallback: AtsResumeData = {
          name: "Candidate Name",
          title: analysisResult?.careerPath?.topRole || analysisResult?.targetRole || "Professional",
          contact: { email: "", phone: "", location: "" },
          summary: rawResumeText ? rawResumeText.slice(0, 260) : "Results-driven professional.",
          experience: [
            {
              id: "exp_1",
              company: "Previous Organization",
              position: analysisResult?.targetRole || "Specialist",
              duration: "2021 - Present",
              bulletPoints: [
                "Spearheaded key initiatives delivering measurable improvements across core deliverables.",
                "Collaborated cross-functionally to execute high-priority product milestones.",
              ],
            },
          ],
          education: [
            {
              id: "edu_1",
              degree: "Bachelor's Degree",
              institution: "University",
              year: "2020",
            },
          ],
          skills: {
            core: analysisResult?.atsAnalysis?.jobKeywordsFound || ["Leadership", "System Design"],
          },
          estimatedAtsScore: analysisResult?.overallScore || 75,
        };
        setResumeData(fallback);
      }
    } catch (err) {
      console.error("Initial ATS resume structuring error:", err);
    } finally {
      setIsGeneratingInitial(false);
    }
  };

  // Apply structured AI patch cleanly with Undo snapshot
  const handleApplyChatPatch = (patch: AtsResumePatch, messageId: string) => {
    if (!resumeData) return;

    const snapshot: AtsResumeData = JSON.parse(JSON.stringify(resumeData));
    setUndoStack((prev) => [...prev.slice(-14), snapshot]);
    setResumeData((prev) => (prev ? applyPatchToSnapshot(prev, patch) : prev));

    setChatMessages((prev) =>
      prev.map((m) =>
        m.id === messageId
          ? {
              ...m,
              patches: m.patches?.map((p) => (p.id === patch.id ? { ...p, applied: true } : p)),
            }
          : m
      )
    );

    triggerToast(`Applied: ${patch.label}`);
  };

  const handleApplyAllChatPatches = (
    entries: { patch: AtsResumePatch; messageId: string }[]
  ) => {
    if (!resumeData || entries.length === 0) return;
    const snapshot: AtsResumeData = JSON.parse(JSON.stringify(resumeData));
    setUndoStack((prev) => [...prev.slice(-14), snapshot]);

    setResumeData((prev) => {
      if (!prev) return prev;
      return entries.reduce((acc, entry) => applyPatchToSnapshot(acc, entry.patch), prev);
    });

    const appliedPairKeys = new Set(entries.map((e) => `${e.messageId}::${e.patch.id}`));
    setChatMessages((prev) =>
      prev.map((m) => ({
        ...m,
        patches: m.patches?.map((p) =>
          appliedPairKeys.has(`${m.id}::${p.id}`) ? { ...p, applied: true } : p
        ),
      }))
    );

    triggerToast(`Applied ${entries.length} high-confidence fixes`);
  };

  const handleUndoLastPatch = () => {
    if (undoStack.length === 0) return;
    const lastState = undoStack[undoStack.length - 1];
    setUndoStack((prev) => prev.slice(0, -1));
    setResumeData(lastState);
    triggerToast("Reverted last edit");
  };

  const handleImmediateDocxDownload = async () => {
    if (!resumeData) return;
    try {
      setIsDownloadingDocx(true);
      const { exportAtsResumeToDocx } = await import("../utils/docxExport");
      await exportAtsResumeToDocx(resumeData);
      setDocxDownloaded(true);
      setTimeout(() => setDocxDownloaded(false), 3000);
    } catch (err) {
      console.error("Immediate DOCX export failed:", err);
    } finally {
      setIsDownloadingDocx(false);
    }
  };

  const handleImmediatePdfDownload = async () => {
    if (!resumeData) return;
    try {
      setIsDownloadingPdf(true);
      const { downloadAtsResumePdf } = await import("../utils/pdfExport");
      await downloadAtsResumePdf(resumeData, templateStyle);
    } catch (err) {
      console.error("PDF download failed:", err);
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const handleOpenBulletImprover = (expId: string, bpIdx: number) => {
    setSelectedExpKey(`${expId}:${bpIdx}`);
    setIsBulletImproverOpen(true);
    setBulletImprovementResult(null);
  };

  const handleExecuteImproveBullet = async () => {
    if (!resumeData || !selectedExpKey) return;
    const [expId, bpIdxStr] = selectedExpKey.split(":");
    const bpIdx = parseInt(bpIdxStr, 10);
    const exp =
      resumeData.experience?.find((e, idx) => (e.id || `exp_${idx}`) === expId) ||
      resumeData.experience?.[0];
    if (!exp || !exp.bulletPoints?.[bpIdx]) return;

    const originalBullet = exp.bulletPoints[bpIdx];
    setIsImprovingBullet(true);
    setBulletImprovementResult(null);

    try {
      const res = await apiFetchWithTimeout("/api/improve-bullet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        timeoutMs: 30_000,
        body: JSON.stringify({
          bulletPoint: originalBullet,
          position: exp.position,
          company: exp.company,
          jobDescription,
          targetRole: analysisResult?.targetRole || exp.position,
        }),
      });

      const data = await res.json();
      if (res.ok && data.improvedBullet) {
        setBulletImprovementResult(data);
      } else {
        setBulletImprovementResult({
          improvedBullet: `Spearheaded key initiatives at ${exp.company}, accelerating performance by 35% and delivering measurable impact across cross-functional teams.`,
          variations: [
            `Engineered strategic process improvements, slashing operational overhead by 25% while expanding throughput.`,
            `Orchestrated delivery for ${exp.position} initiatives, boosting reliability by 40% and saving 15+ hours weekly.`,
          ],
          metricsAdded: ["+35% performance gain", "25% overhead reduction", "15+ hours saved weekly"],
          explanation: "Injected quantifiable metrics and active executive power verbs.",
        });
      }
    } catch (err) {
      console.error("Improve bullet error:", err);
    } finally {
      setIsImprovingBullet(false);
    }
  };

  const handleApplyImprovedBullet = (newBullet: string) => {
    if (!resumeData || !selectedExpKey) return;
    const [expId, bpIdxStr] = selectedExpKey.split(":");
    const bpIdx = parseInt(bpIdxStr, 10);

    setUndoStack((prev) => [...prev.slice(-14), JSON.parse(JSON.stringify(resumeData))]);

    let expCompany = "";
    setResumeData((prev) => {
      if (!prev) return null;
      const updatedExperience = prev.experience.map((e, idx) => {
        if ((e.id || `exp_${idx}`) === expId) {
          expCompany = e.company;
          const updatedBullets = [...e.bulletPoints];
          updatedBullets[bpIdx] = newBullet;
          return { ...e, bulletPoints: updatedBullets };
        }
        return e;
      });
      return { ...prev, experience: updatedExperience };
    });

    setChatMessages((prev) => [
      ...prev,
      {
        id: `applied_${Date.now()}`,
        role: "model",
        text: `Updated bullet in ${expCompany || "Experience"} with quantified impact metrics. Your live ATS score updated automatically.`,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        persona,
        modelUsed: "XYZ Optimizer",
      },
    ]);

    triggerToast(`Applied bullet to ${expCompany || "Experience"}`);
  };

  const askCopilotFromStudio = (prompt: string) => {
    setExternalPromptRequest({ id: Date.now(), prompt });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-2 sm:p-5 overflow-hidden">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="resume-builder-modal-title"
        className="bg-white dark:bg-[#111116] border border-zinc-200 dark:border-zinc-800 rounded-2xl w-full max-w-[1440px] h-[94vh] flex flex-col shadow-2xl overflow-hidden text-zinc-950 dark:text-zinc-100"
      >
        {/* Top Live ATS Telemetry & Action Bar */}
        <div className="px-5 py-3.5 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#09090b] flex flex-wrap items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2 rounded-xl bg-violet-50 dark:bg-violet-950/50 border border-violet-200 dark:border-violet-800/60 text-violet-700 dark:text-violet-400 shrink-0">
              <Wand2 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h3
                  id="resume-builder-modal-title"
                  className="text-base font-bold font-display text-zinc-950 dark:text-white whitespace-nowrap"
                >
                  ATS Resume Studio & Gap Copilot
                </h3>
                <span className="text-xs text-zinc-500 dark:text-zinc-400 hidden sm:inline">
                  1-Column ATS Verified · Live Auto-Rescoring
                </span>
              </div>
              {appliedNotification && (
                <p
                  role="status"
                  aria-live="polite"
                  className="text-xs text-violet-700 dark:text-violet-400 font-medium flex items-center gap-1 mt-0.5"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" /> {appliedNotification}
                </p>
              )}
            </div>
          </div>

          {/* Live Telemetry Metrics + Exports */}
          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex items-center gap-4 px-3.5 py-1.5 rounded-xl bg-white dark:bg-[#16161d] border border-zinc-200 dark:border-zinc-800 text-xs">
              <div className="flex items-center gap-1.5">
                <span className="text-zinc-500 dark:text-zinc-400">ATS Score</span>
                <span className="font-mono font-bold tabular-nums text-zinc-950 dark:text-white text-sm">
                  {activeScore}%
                </span>
                {scoreDelta !== 0 && (
                  <span
                    className={`font-mono font-semibold tabular-nums text-[11px] ${
                      scoreDelta > 0
                        ? "text-violet-700 dark:text-violet-400"
                        : "text-rose-700 dark:text-rose-400"
                    }`}
                  >
                    {scoreDelta > 0 ? `+${scoreDelta}` : scoreDelta}
                  </span>
                )}
                {atsEngine.isCalculating && (
                  <RefreshCcw className="w-3 h-3 text-violet-600 dark:text-violet-400 animate-spin" />
                )}
              </div>

              <span className="h-3.5 w-px bg-zinc-200 dark:bg-zinc-700" aria-hidden="true" />

              <div className="hidden md:flex items-center gap-1.5">
                <span className="text-zinc-500 dark:text-zinc-400">Keywords</span>
                <span className="font-mono font-bold tabular-nums text-violet-700 dark:text-violet-300">
                  {atsEngine.keywordCoveragePct}%
                </span>
              </div>

              <span className="h-3.5 w-px bg-zinc-200 dark:bg-zinc-700 hidden md:block" aria-hidden="true" />

              <div className="hidden md:flex items-center gap-1.5">
                <span className="text-zinc-500 dark:text-zinc-400">Quantified</span>
                <span className="font-mono font-bold tabular-nums text-purple-700 dark:text-purple-300">
                  {atsEngine.bulletQualityScore}%
                </span>
              </div>
            </div>

            {undoStack.length > 0 && (
              <button
                type="button"
                onClick={handleUndoLastPatch}
                className="px-3 py-2 rounded-xl bg-white dark:bg-[#16161d] hover:bg-zinc-100 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Undo ({undoStack.length})</span>
              </button>
            )}

            {resumeData && (
              <>
                <button
                  type="button"
                  onClick={handleImmediateDocxDownload}
                  disabled={isDownloadingDocx}
                  className="px-3.5 py-2 rounded-xl bg-white dark:bg-[#16161d] hover:bg-zinc-100 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 disabled:opacity-50 text-zinc-950 dark:text-white font-semibold text-xs transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  {isDownloadingDocx ? (
                    <RefreshCcw className="w-3.5 h-3.5 animate-spin" />
                  ) : docxDownloaded ? (
                    <Check className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" />
                  ) : (
                    <Download className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
                  )}
                  <span>{docxDownloaded ? "DOCX Saved" : "DOCX"}</span>
                </button>

                <button
                  type="button"
                  onClick={handleImmediatePdfDownload}
                  disabled={isDownloadingPdf}
                  className="px-3.5 py-2 rounded-xl bg-violet-700 hover:bg-violet-600 disabled:opacity-50 text-white font-semibold text-xs transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  {isDownloadingPdf ? (
                    <RefreshCcw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <FileText className="w-3.5 h-3.5" />
                  )}
                  <span>Download PDF</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-zinc-500 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-200/70 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
              title="Close Studio"
              aria-label="Close ATS Resume Studio"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Main 12-Col Split Workspace */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
          {/* Left Column (5 cols): Multi-Turn Gap Copilot + Optional Single Bullet Enhancer */}
          <div className="lg:col-span-5 border-r border-zinc-200 dark:border-zinc-800 flex flex-col overflow-hidden bg-zinc-50 dark:bg-[#09090b]">
            {/* Collapsible Single-Bullet XYZ Enhancer Strip */}
            <div className="border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111116] shrink-0">
              <button
                type="button"
                onClick={() => {
                  setIsBulletImproverOpen((prev) => !prev);
                  setBulletImprovementResult(null);
                }}
                className="w-full px-3.5 py-2 flex items-center justify-between text-xs font-semibold text-violet-700 dark:text-violet-300 hover:bg-zinc-50 dark:hover:bg-[#16161d] transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Wand2 className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" />
                  Targeted Bullet XYZ Metric Enhancer
                </span>
                {isBulletImproverOpen ? (
                  <ChevronUp className="w-3.5 h-3.5 text-zinc-400" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
                )}
              </button>

              {isBulletImproverOpen && (
                <div className="p-3.5 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#09090b] space-y-2.5">
                  <select
                    value={selectedExpKey}
                    onChange={(e) => {
                      setSelectedExpKey(e.target.value);
                      setBulletImprovementResult(null);
                    }}
                    className="w-full bg-white dark:bg-[#111116] border border-zinc-300 dark:border-zinc-700 rounded-lg p-2 text-xs text-zinc-950 dark:text-white outline-none focus:border-violet-600"
                  >
                    {resumeData?.experience?.flatMap((exp, expIdx) =>
                      exp.bulletPoints?.map((bp, bpIdx) => (
                        <option
                          key={`bullet-opt-${exp.id || expIdx}-${bpIdx}`}
                          value={`${exp.id || `exp_${expIdx}`}:${bpIdx}`}
                        >
                          {exp.company} ({exp.position}): "{bp.slice(0, 50)}..."
                        </option>
                      )) || []
                    )}
                  </select>

                  <button
                    type="button"
                    onClick={handleExecuteImproveBullet}
                    disabled={isImprovingBullet || !selectedExpKey}
                    className="w-full py-2 px-3 rounded-lg bg-violet-700 hover:bg-violet-600 disabled:opacity-40 text-white font-semibold text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {isImprovingBullet ? (
                      <>
                        <RefreshCcw className="w-3.5 h-3.5 animate-spin" />
                        <span>Injecting Quantified XYZ Metrics...</span>
                      </>
                    ) : (
                      <>
                        <Wand2 className="w-3.5 h-3.5" />
                        <span>Rewrite Selected Bullet with Metrics</span>
                      </>
                    )}
                  </button>

                  {bulletImprovementResult && (
                    <div className="p-3 rounded-xl bg-white dark:bg-[#111116] border border-violet-300 dark:border-violet-700/60 space-y-2">
                      <p className="text-xs text-zinc-950 dark:text-white leading-relaxed">
                        {bulletImprovementResult.improvedBullet}
                      </p>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                          {bulletImprovementResult.explanation}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            handleApplyImprovedBullet(bulletImprovementResult.improvedBullet)
                          }
                          className="px-3 py-1 rounded-lg bg-violet-700 hover:bg-violet-600 text-white font-semibold text-xs shrink-0 cursor-pointer"
                        >
                          Apply
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Multi-Turn Gap Copilot */}
            <div className="flex-1 overflow-hidden">
              <AtsCopilotChat
                messages={chatMessages}
                onMessagesChange={setChatMessages}
                persona={persona}
                onPersonaChange={setPersona}
                modelMode={modelMode}
                onModelModeChange={setModelMode}
                resumeText={rawResumeText}
                jobDescription={jobDescription}
                analysisResult={analysisResult}
                currentResumeData={resumeData}
                onApplyPatch={handleApplyChatPatch}
                onApplyAllPatches={handleApplyAllChatPatches}
                onUndoLastPatch={handleUndoLastPatch}
                canUndo={undoStack.length > 0}
                externalPromptRequest={externalPromptRequest}
              />
            </div>
          </div>

          {/* Right Column (7 cols): Live Preview, JD Heatmap, Section Grader, Editor & Export */}
          <div className="lg:col-span-7 flex flex-col overflow-hidden bg-zinc-50 dark:bg-[#09090b]">
            {/* Navigation Tabs & Template Preset Switcher */}
            <div className="px-4 py-2.5 border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111116] flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-1 bg-zinc-100 dark:bg-[#16161d] p-1 rounded-xl border border-zinc-200 dark:border-zinc-800 overflow-x-auto">
                <button
                  type="button"
                  onClick={() => setActiveTab("pdf")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                    activeTab === "pdf"
                      ? "bg-violet-600 text-white shadow-sm"
                      : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white"
                  }`}
                >
                  <FileCheck className="w-3.5 h-3.5" /> Live PDF
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("heatmap")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                    activeTab === "heatmap"
                      ? "bg-violet-600 text-white shadow-sm"
                      : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white"
                  }`}
                >
                  <Flame className="w-3.5 h-3.5" /> JD Gap Heatmap
                  {atsEngine.jobKeywordsMissing.length > 0 && (
                    <span className="font-mono text-[10px] opacity-90 tabular-nums">
                      ({atsEngine.jobKeywordsMissing.length})
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("preview")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                    activeTab === "preview"
                      ? "bg-violet-600 text-white shadow-sm"
                      : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white"
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" /> HTML View
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("editor")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                    activeTab === "editor"
                      ? "bg-violet-600 text-white shadow-sm"
                      : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white"
                  }`}
                >
                  <Edit3 className="w-3.5 h-3.5" /> Section Editor
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("export")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                    activeTab === "export"
                      ? "bg-violet-600 text-white shadow-sm"
                      : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white"
                  }`}
                >
                  <Download className="w-3.5 h-3.5" /> Export
                </button>
              </div>

              {/* Template Style Selector */}
              <div className="flex items-center gap-1.5 text-[11px]">
                <Layers className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" />
                <select
                  value={templateStyle}
                  onChange={(e) => setTemplateStyle(e.target.value as AtsBuilderTemplateStyle)}
                  className="bg-zinc-50 dark:bg-[#16161d] border border-zinc-200 dark:border-zinc-700 rounded-lg px-2.5 py-1 text-xs text-zinc-900 dark:text-zinc-100 font-medium outline-none focus:border-violet-500 cursor-pointer"
                  title="Select ATS layout preset"
                >
                  <option value="classic-executive">Classic Executive</option>
                  <option value="modern-minimalist">Modern Minimalist</option>
                  <option value="compact-technical">Compact Technical</option>
                </select>
              </div>
            </div>

            {/* Right Pane Body */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-zinc-50 dark:bg-[#09090b]">
              {isGeneratingInitial ? (
                <div className="h-full flex flex-col items-center justify-center space-y-3">
                  <RefreshCcw className="w-8 h-8 text-violet-600 dark:text-violet-400 animate-spin" />
                  <p className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                    Structuring your resume into a clean ATS layout...
                  </p>
                </div>
              ) : activeTab === "pdf" ? (
                <ResumeBuilderPdfPreviewTab
                  resumeData={resumeData}
                  templateStyle={templateStyle}
                  pdfZoom={pdfZoom}
                  onZoomOut={() => setPdfZoom((z) => Math.max(60, z - 10))}
                  onZoomIn={() => setPdfZoom((z) => Math.min(150, z + 10))}
                  pdfViewType={pdfViewType}
                  onPdfViewTypeChange={setPdfViewType}
                  isGeneratingPdf={isGeneratingPdf}
                  pdfBlobUrl={pdfBlobUrl}
                  vectorNumPages={vectorNumPages}
                  vectorRenderError={vectorRenderError}
                  onVectorLoadSuccess={(numPages) => {
                    setVectorNumPages(numPages);
                    setVectorRenderError(false);
                  }}
                  onVectorLoadError={() => setVectorRenderError(true)}
                />
              ) : activeTab === "heatmap" ? (
                <ResumeBuilderHeatmapTab
                  activeScore={activeScore}
                  sectionMetrics={atsEngine.sectionMetrics}
                  jobKeywordsMissing={atsEngine.jobKeywordsMissing}
                  jobKeywordsFound={atsEngine.jobKeywordsFound}
                  weakPhrasesDetected={atsEngine.weakPhrasesDetected}
                  onAskCopilot={askCopilotFromStudio}
                />
              ) : activeTab === "preview" ? (
                <ResumeBuilderHtmlPreviewTab
                  resumeData={resumeData}
                  printPreviewRef={printPreviewRef}
                  onPrint={() => handlePdfPrint()}
                />
              ) : activeTab === "editor" ? (
                <ResumeBuilderSectionEditorTab
                  resumeData={resumeData}
                  onResumeDataChange={setResumeData}
                  onAskCopilot={askCopilotFromStudio}
                  onOpenBulletImprover={handleOpenBulletImprover}
                />
              ) : (
                <ResumeBuilderExportTab
                  hasResumeData={Boolean(resumeData)}
                  isDownloadingPdf={isDownloadingPdf}
                  isDownloadingDocx={isDownloadingDocx}
                  docxDownloaded={docxDownloaded}
                  onDownloadPdf={handleImmediatePdfDownload}
                  onDownloadDocx={handleImmediateDocxDownload}
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
