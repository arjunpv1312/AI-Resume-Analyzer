import React, { useState, useEffect, useRef } from "react";
import { RefreshCcw } from "lucide-react";
import { useReactToPrint } from "react-to-print";
import type { AtsResumeData } from "../utils/docxExport";
import type { AtsBuilderTemplateStyle } from "../utils/pdfExport";
import { applyPatchToSnapshot } from "../utils/resumePatch";
import { apiFetchWithTimeout } from "../utils/apiError";
import { useAtsScoreEngine } from "../hooks/useAtsScoreEngine";
import {
  buildFallbackBuilderResume,
  buildFallbackBulletImprovement,
  createDefaultStudioCopilotMessages,
  parseSelectedBulletKey,
  type BulletImprovementResult,
} from "../utils/resumeBuilderFallbacks";
import { AtsCopilotChat } from "./AtsCopilotChat";
import {
  ResumeBuilderBulletImproverStrip,
  ResumeBuilderHeader,
  ResumeBuilderTabBar,
  type ResumeBuilderTabId,
} from "./ResumeBuilderChrome";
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

  const [localChatMessages, setLocalChatMessages] = useState<AtsChatMessage[]>(
    createDefaultStudioCopilotMessages
  );
  const chatMessages = sharedChatMessages !== undefined ? sharedChatMessages : localChatMessages;
  const setChatMessages = onSharedChatMessagesChange || setLocalChatMessages;

  const [localPersona, setLocalPersona] = useState<AtsChatPersona>("scanner");
  const persona = sharedPersona !== undefined ? sharedPersona : localPersona;
  const setPersona = onSharedPersonaChange || setLocalPersona;

  const [localModelMode, setLocalModelMode] = useState<AtsChatModelMode>("auto");
  const modelMode = sharedModelMode !== undefined ? sharedModelMode : localModelMode;
  const setModelMode = onSharedModelModeChange || setLocalModelMode;

  const [activeTab, setActiveTab] = useState<ResumeBuilderTabId>("pdf");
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
  const [bulletImprovementResult, setBulletImprovementResult] =
    useState<BulletImprovementResult | null>(null);

  const printPreviewRef = useRef<HTMLDivElement>(null);
  const pdfBlobUrlRef = useRef<string | null>(null);
  const toastTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const docxToastTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isMountedRef = useRef(true);
  const handlePdfPrint = useReactToPrint({
    contentRef: printPreviewRef,
  });

  const triggerToast = (msg: string) => {
    setAppliedNotification(msg);
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    toastTimeoutRef.current = setTimeout(() => {
      if (isMountedRef.current) setAppliedNotification(null);
    }, 3200);
  };

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
      if (docxToastTimeoutRef.current) clearTimeout(docxToastTimeoutRef.current);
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
      if (!isMountedRef.current) return;
      if (res.ok && data.name) {
        setResumeData(data);
      } else {
        setResumeData(buildFallbackBuilderResume(rawResumeText, analysisResult));
      }
    } catch (err) {
      console.error("Initial ATS resume structuring error:", err);
    } finally {
      if (isMountedRef.current) setIsGeneratingInitial(false);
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
      if (!isMountedRef.current) return;
      setDocxDownloaded(true);
      if (docxToastTimeoutRef.current) clearTimeout(docxToastTimeoutRef.current);
      docxToastTimeoutRef.current = setTimeout(() => {
        if (isMountedRef.current) setDocxDownloaded(false);
      }, 3000);
    } catch (err) {
      console.error("Immediate DOCX export failed:", err);
    } finally {
      if (isMountedRef.current) setIsDownloadingDocx(false);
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
      if (isMountedRef.current) setIsDownloadingPdf(false);
    }
  };

  const handleOpenBulletImprover = (expId: string, bpIdx: number) => {
    setSelectedExpKey(`${expId}:${bpIdx}`);
    setIsBulletImproverOpen(true);
    setBulletImprovementResult(null);
  };

  const handleExecuteImproveBullet = async () => {
    if (!resumeData) return;
    const parsed = parseSelectedBulletKey(selectedExpKey);
    if (!parsed) return;
    const { expId, bpIdx } = parsed;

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
      if (!isMountedRef.current) return;
      if (res.ok && data.improvedBullet) {
        setBulletImprovementResult(data);
      } else {
        setBulletImprovementResult(buildFallbackBulletImprovement(exp.company, exp.position));
      }
    } catch (err) {
      console.error("Improve bullet error:", err);
    } finally {
      if (isMountedRef.current) setIsImprovingBullet(false);
    }
  };

  const handleApplyImprovedBullet = (newBullet: string) => {
    if (!resumeData) return;
    const parsed = parseSelectedBulletKey(selectedExpKey);
    if (!parsed) return;
    const { expId, bpIdx } = parsed;

    setUndoStack((prev) => [...prev.slice(-14), JSON.parse(JSON.stringify(resumeData))]);

    let expCompany = "";
    setResumeData((prev) => {
      if (!prev) return null;
      const updatedExperience = prev.experience.map((e, idx) => {
        if ((e.id || `exp_${idx}`) === expId) {
          expCompany = e.company;
          const updatedBullets = [...e.bulletPoints];
          if (bpIdx < updatedBullets.length) {
            updatedBullets[bpIdx] = newBullet;
          }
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
        <ResumeBuilderHeader
          activeScore={activeScore}
          scoreDelta={scoreDelta}
          isCalculating={atsEngine.isCalculating}
          keywordCoveragePct={atsEngine.keywordCoveragePct}
          bulletQualityScore={atsEngine.bulletQualityScore}
          appliedNotification={appliedNotification}
          undoCount={undoStack.length}
          hasResumeData={Boolean(resumeData)}
          isDownloadingDocx={isDownloadingDocx}
          docxDownloaded={docxDownloaded}
          isDownloadingPdf={isDownloadingPdf}
          onUndo={handleUndoLastPatch}
          onDownloadDocx={handleImmediateDocxDownload}
          onDownloadPdf={handleImmediatePdfDownload}
          onClose={onClose}
        />

        {/* Main 12-Col Split Workspace */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
          <div className="lg:col-span-5 border-r border-zinc-200 dark:border-zinc-800 flex flex-col overflow-hidden bg-zinc-50 dark:bg-[#09090b]">
            <ResumeBuilderBulletImproverStrip
              resumeData={resumeData}
              isOpen={isBulletImproverOpen}
              selectedExpKey={selectedExpKey}
              isImprovingBullet={isImprovingBullet}
              bulletImprovementResult={bulletImprovementResult}
              onToggleOpen={() => {
                setIsBulletImproverOpen((prev) => !prev);
                setBulletImprovementResult(null);
              }}
              onChangeSelectedExpKey={(value) => {
                setSelectedExpKey(value);
                setBulletImprovementResult(null);
              }}
              onExecuteImprove={handleExecuteImproveBullet}
              onApplyImprovedBullet={handleApplyImprovedBullet}
            />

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

          <div className="lg:col-span-7 flex flex-col overflow-hidden bg-zinc-50 dark:bg-[#09090b]">
            <ResumeBuilderTabBar
              activeTab={activeTab}
              missingKeywordsCount={atsEngine.jobKeywordsMissing.length}
              templateStyle={templateStyle}
              onSelectTab={setActiveTab}
              onChangeTemplateStyle={setTemplateStyle}
            />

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
