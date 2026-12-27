import React, { useState, useEffect, useRef } from "react";
import { RefreshCcw } from "lucide-react";
import { useReactToPrint } from "react-to-print";
import type { AtsResumeData } from "../utils/docxExport";
import type { AtsBuilderTemplateStyle } from "../utils/pdfExport";
import { applyPatchToSnapshot } from "../utils/resumePatch";
import { useAtsScoreEngine } from "../hooks/useAtsScoreEngine";
import { useResumeBuilderActions } from "../hooks/useResumeBuilderActions";
import { createDefaultStudioCopilotMessages } from "../utils/resumeBuilderFallbacks";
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
  const [pdfZoom, setPdfZoom] = useState<number>(100);
  const [pdfViewType, setPdfViewType] = useState<"native" | "stage">("native");
  const [vectorNumPages, setVectorNumPages] = useState<number>(1);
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

  const {
    isGeneratingInitial,
    undoStack,
    appliedNotification,
    pdfBlobUrl,
    isGeneratingPdf,
    vectorRenderError,
    setVectorRenderError,
    isDownloadingPdf,
    isDownloadingDocx,
    docxDownloaded,
    isBulletImproverOpen,
    setIsBulletImproverOpen,
    selectedExpKey,
    setSelectedExpKey,
    isImprovingBullet,
    bulletImprovementResult,
    setBulletImprovementResult,
    handleApplyChatPatch,
    handleApplyAllChatPatches,
    handleUndoLastPatch,
    handleImmediateDocxDownload,
    handleImmediatePdfDownload,
    handleOpenBulletImprover,
    handleExecuteImproveBullet,
    handleApplyImprovedBullet,
  } = useResumeBuilderActions({
    isOpen,
    resumeData,
    setResumeData,
    setChatMessages,
    persona,
    templateStyle,
    rawResumeText,
    jobDescription,
    analysisResult,
  });

  const printPreviewRef = useRef<HTMLDivElement>(null);
  const lastFramedSkillRef = useRef<string | null>(null);
  const handlePdfPrint = useReactToPrint({
    contentRef: printPreviewRef,
  });

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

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
  }, [isOpen, pendingPatchToApply, resumeData, handleApplyChatPatch, onClearPendingPatch]);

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
