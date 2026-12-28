import React, { Suspense, useEffect } from "react";
import { Bot, Wand2, X } from "lucide-react";
import { PanelErrorBoundary } from "./AppErrorBoundary";
import { LazyPanelFallback } from "./WorkspaceTabsSection";
import { WorkspaceLinkedInModals } from "./WorkspaceLinkedInModals";
import type { AnalysisHistoryItem } from "./SessionHistoryDrawer";
import type { AtsResumeData } from "../utils/docxExport";
import { lazyWithRetry } from "../utils/lazyWithRetry";
import type {
  AnalysisResult,
  AtsChatMessage,
  AtsChatModelMode,
  AtsChatPersona,
  AtsResumePatch,
  EngineTraceEntry,
} from "../types";

const PdfExportPreviewModal = lazyWithRetry(() =>
  import("./PdfExportPreviewModal").then((m) => ({
    default: m.PdfExportPreviewModal,
  }))
);
const SessionHistoryDrawer = lazyWithRetry(() =>
  import("./SessionHistoryDrawer").then((m) => ({
    default: m.SessionHistoryDrawer,
  }))
);
const AtsCopilotChat = lazyWithRetry(() =>
  import("./AtsCopilotChat").then((m) => ({ default: m.AtsCopilotChat }))
);
const ResumeBuilderModal = lazyWithRetry(() =>
  import("./ResumeBuilderModal").then((m) => ({ default: m.ResumeBuilderModal }))
);
const EngineTraceDrawer = lazyWithRetry(() =>
  import("./EngineTraceDrawer").then((m) => ({ default: m.EngineTraceDrawer }))
);
const FullReportPrintView = lazyWithRetry(() =>
  import("./FullReportPrintView").then((m) => ({
    default: m.FullReportPrintView,
  }))
);

export interface WorkspaceOverlayHostProps {
  result: AnalysisResult | null;
  file: File | null;
  jobDescription: string;
  linkedinUrl: string;
  linkedinData: string;
  linkedInTrustScore: number | null;
  linkedInTrustReport: any | null;
  history: AnalysisHistoryItem[];
  compareIds: string[];
  editingVersionId: string | null;
  editVersionName: string;
  isHistoryOpen: boolean;
  isConnectLinkedInModalOpen: boolean;
  isLinkedInVerificationModalOpen: boolean;
  isComparisonModalOpen: boolean;
  isShareTrustScoreOpen: boolean;
  isTrustScoreWalkthroughOpen: boolean;
  isPdfPreviewOpen: boolean;
  selectedMissingKeyword: string | null;
  keywordHelperAnchor: { top: number; left: number } | null;
  isResumeBuilderOpen: boolean;
  isCopilotDrawerOpen: boolean;
  isTraceDrawerOpen: boolean;
  selectedSkillToFrame: string | null;
  sharedResumeData: AtsResumeData | null;
  sharedChatMessages: AtsChatMessage[];
  sharedChatPersona: AtsChatPersona;
  sharedChatModelMode: AtsChatModelMode;
  pendingPatchToApply: { patch: AtsResumePatch; messageId: string } | null;
  copilotExternalPrompt: { id: number; prompt: string } | null;
  isBatchApplyingPatches: boolean;
  canUndoBatchPatch: boolean;
  clientTraces: EngineTraceEntry[];
  fullReportPrintRef: React.RefObject<HTMLDivElement | null>;
  onCloseConnectLinkedInModal: () => void;
  onCloseLinkedInVerificationModal: () => void;
  onCloseComparisonModal: () => void;
  onCloseShareTrustScore: () => void;
  onOpenShareTrustScore: () => void;
  onCloseTrustScoreWalkthrough: () => void;
  onOpenTrustScoreWalkthrough: () => void;
  onClosePdfPreview: () => void;
  onClearMissingKeyword: () => void;
  onOpenBuilderForSkill: (skillName: string) => void;
  onCloseHistory: () => void;
  onSetEditingVersionId: (id: string | null) => void;
  onSetEditVersionName: (name: string) => void;
  onRenameHistoryItem: (id: string, name: string) => void;
  onTakeSnapshot: () => void;
  onRestoreHistoryVersion: (item: AnalysisHistoryItem) => void;
  onToggleCompare: (id: string, e: React.MouseEvent) => void;
  onDeleteHistoryItem: (id: string, e: React.MouseEvent) => void;
  onOpenComparisonModal: () => void;
  onToggleCopilotDrawer: () => void;
  onCloseCopilotDrawer: () => void;
  onCloseResumeBuilder: () => void;
  onOpenResumeBuilderFromCopilot: () => void;
  onCloseTraceDrawer: () => void;
  onSetSharedResumeData: React.Dispatch<React.SetStateAction<AtsResumeData | null>>;
  onSetSharedChatMessages: React.Dispatch<React.SetStateAction<AtsChatMessage[]>>;
  onSetSharedChatPersona: React.Dispatch<React.SetStateAction<AtsChatPersona>>;
  onSetSharedChatModelMode: React.Dispatch<React.SetStateAction<AtsChatModelMode>>;
  onClearPendingPatch: () => void;
  onApplyPatchFromDrawer: (patch: AtsResumePatch, messageId: string) => void;
  onApplyBatchPatchesFromDrawer: (
    entries: { messageId: string; patch: AtsResumePatch }[]
  ) => Promise<void> | void;
  onUndoBatchFromDrawer: () => void;
  onLinkedInVerificationComplete: (score: number, report?: any) => void;
  onLinkedInSave: (newUrl: string, newData?: string, verifiedScore?: number) => void;
  onLinkedInDisconnect: () => void;
  onSaveVerifiedLinkedInData: (url: string, data: string, trustScore: number) => void;
}

export const WorkspaceOverlayHost: React.FC<WorkspaceOverlayHostProps> = ({
  result,
  file,
  jobDescription,
  linkedinUrl,
  linkedinData,
  linkedInTrustScore,
  linkedInTrustReport,
  history,
  compareIds,
  editingVersionId,
  editVersionName,
  isHistoryOpen,
  isConnectLinkedInModalOpen,
  isLinkedInVerificationModalOpen,
  isComparisonModalOpen,
  isShareTrustScoreOpen,
  isTrustScoreWalkthroughOpen,
  isPdfPreviewOpen,
  selectedMissingKeyword,
  keywordHelperAnchor,
  isResumeBuilderOpen,
  isCopilotDrawerOpen,
  isTraceDrawerOpen,
  selectedSkillToFrame,
  sharedResumeData,
  sharedChatMessages,
  sharedChatPersona,
  sharedChatModelMode,
  pendingPatchToApply,
  copilotExternalPrompt,
  isBatchApplyingPatches,
  canUndoBatchPatch,
  clientTraces,
  fullReportPrintRef,
  onCloseConnectLinkedInModal,
  onCloseLinkedInVerificationModal,
  onCloseComparisonModal,
  onCloseShareTrustScore,
  onOpenShareTrustScore,
  onCloseTrustScoreWalkthrough,
  onOpenTrustScoreWalkthrough,
  onClosePdfPreview,
  onClearMissingKeyword,
  onOpenBuilderForSkill,
  onCloseHistory,
  onSetEditingVersionId,
  onSetEditVersionName,
  onRenameHistoryItem,
  onTakeSnapshot,
  onRestoreHistoryVersion,
  onToggleCompare,
  onDeleteHistoryItem,
  onOpenComparisonModal,
  onToggleCopilotDrawer,
  onCloseCopilotDrawer,
  onCloseResumeBuilder,
  onOpenResumeBuilderFromCopilot,
  onCloseTraceDrawer,
  onSetSharedResumeData,
  onSetSharedChatMessages,
  onSetSharedChatPersona,
  onSetSharedChatModelMode,
  onClearPendingPatch,
  onApplyPatchFromDrawer,
  onApplyBatchPatchesFromDrawer,
  onUndoBatchFromDrawer,
  onLinkedInVerificationComplete,
  onLinkedInSave,
  onLinkedInDisconnect,
  onSaveVerifiedLinkedInData,
}) => {
  const resumeContextText =
    result?.summary || jobDescription || (file ? `File: ${file.name}` : "");

  const builderResumeText =
    result?.atsMetadata?.rawText ||
    result?.resumeRewriteDraft ||
    result?.summary ||
    result?.executiveSummary ||
    file?.name ||
    "";

  const candidateName =
    linkedInTrustReport?.candidateName ||
    (file ? file.name.replace(/\.[^/.]+$/, "") : "Candidate");

  useEffect(() => {
    if (!result || isResumeBuilderOpen || !isCopilotDrawerOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseCopilotDrawer();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [result, isResumeBuilderOpen, isCopilotDrawerOpen, onCloseCopilotDrawer]);

  return (
    <>
      <WorkspaceLinkedInModals
        result={result}
        resumeContextText={resumeContextText}
        candidateName={candidateName}
        linkedinUrl={linkedinUrl}
        linkedinData={linkedinData}
        linkedInTrustScore={linkedInTrustScore}
        linkedInTrustReport={linkedInTrustReport}
        history={history}
        compareIds={compareIds}
        isConnectLinkedInModalOpen={isConnectLinkedInModalOpen}
        isLinkedInVerificationModalOpen={isLinkedInVerificationModalOpen}
        isComparisonModalOpen={isComparisonModalOpen}
        isShareTrustScoreOpen={isShareTrustScoreOpen}
        isTrustScoreWalkthroughOpen={isTrustScoreWalkthroughOpen}
        selectedMissingKeyword={selectedMissingKeyword}
        keywordHelperAnchor={keywordHelperAnchor}
        onCloseConnectLinkedInModal={onCloseConnectLinkedInModal}
        onCloseLinkedInVerificationModal={onCloseLinkedInVerificationModal}
        onCloseComparisonModal={onCloseComparisonModal}
        onCloseShareTrustScore={onCloseShareTrustScore}
        onOpenShareTrustScore={onOpenShareTrustScore}
        onCloseTrustScoreWalkthrough={onCloseTrustScoreWalkthrough}
        onOpenTrustScoreWalkthrough={onOpenTrustScoreWalkthrough}
        onClearMissingKeyword={onClearMissingKeyword}
        onOpenBuilderForSkill={onOpenBuilderForSkill}
        onRestoreHistoryVersion={onRestoreHistoryVersion}
        onLinkedInVerificationComplete={onLinkedInVerificationComplete}
        onLinkedInSave={onLinkedInSave}
        onLinkedInDisconnect={onLinkedInDisconnect}
        onSaveVerifiedLinkedInData={onSaveVerifiedLinkedInData}
      />

      {isPdfPreviewOpen && (
        <PanelErrorBoundary compact title="PDF Export Preview">
          <Suspense fallback={null}>
            <PdfExportPreviewModal
              key="pdf-export-preview-modal"
              isOpen={isPdfPreviewOpen}
              onClose={onClosePdfPreview}
              result={result}
              fileName={file?.name}
              linkedinUrl={linkedinUrl}
              linkedInTrustScore={linkedInTrustScore}
              candidateName={candidateName}
            />
          </Suspense>
        </PanelErrorBoundary>
      )}

      {isHistoryOpen && (
        <PanelErrorBoundary compact title="Session History Drawer">
          <Suspense fallback={null}>
            <SessionHistoryDrawer
              isOpen={isHistoryOpen}
              onClose={onCloseHistory}
              hasActiveResult={Boolean(result)}
              history={history}
              compareIds={compareIds}
              editingVersionId={editingVersionId}
              editVersionName={editVersionName}
              onSetEditingVersionId={onSetEditingVersionId}
              onSetEditVersionName={onSetEditVersionName}
              onRenameItem={onRenameHistoryItem}
              onTakeSnapshot={onTakeSnapshot}
              onRestoreVersion={onRestoreHistoryVersion}
              onToggleCompare={onToggleCompare}
              onDeleteItem={onDeleteHistoryItem}
              onOpenComparisonModal={onOpenComparisonModal}
            />
          </Suspense>
        </PanelErrorBoundary>
      )}

      {result && !isResumeBuilderOpen && (
        <>
          <button
            type="button"
            aria-expanded={isCopilotDrawerOpen}
            aria-controls="ats-copilot-drawer"
            onClick={onToggleCopilotDrawer}
            className="fixed bottom-6 left-6 z-[180] flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-white/95 dark:bg-[#111116]/95 hover:bg-zinc-50 dark:hover:bg-zinc-900 border border-purple-500/35 text-zinc-950 dark:text-white shadow-2xl transition-colors duration-150 cursor-pointer"
            title="Open ATS Gap Copilot to inspect what is missing and apply 1-click resume fixes"
          >
            <div className="w-7 h-7 rounded-lg bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-[#7e22ce] dark:text-purple-400">
              <Bot className="w-4 h-4" aria-hidden="true" />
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
            <div
              id="ats-copilot-drawer"
              role="dialog"
              aria-modal="false"
              aria-labelledby="ats-copilot-drawer-title"
              className="fixed bottom-20 left-6 z-[190] w-[420px] max-w-[calc(100vw-3rem)] h-[600px] max-h-[calc(100vh-7rem)] rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111116] shadow-2xl overflow-hidden flex flex-col"
            >
              <div className="px-4 py-2.5 bg-zinc-50 dark:bg-zinc-900/90 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2 text-xs font-bold text-zinc-950 dark:text-white">
                  <Wand2 className="w-3.5 h-3.5 text-[#7e22ce] dark:text-purple-400" aria-hidden="true" />
                  <span id="ats-copilot-drawer-title">Synchronized ATS Gap Copilot</span>
                </div>
                <button
                  type="button"
                  onClick={onCloseCopilotDrawer}
                  className="p-1 rounded-lg text-zinc-500 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-200/70 dark:hover:bg-zinc-800 transition-colors duration-150 cursor-pointer"
                  aria-label="Close ATS Gap Copilot Drawer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
              <div className="flex-1 min-h-0">
                <PanelErrorBoundary compact title="ATS Gap Copilot">
                  <Suspense fallback={<LazyPanelFallback />}>
                    <AtsCopilotChat
                      compact
                      messages={sharedChatMessages}
                      onMessagesChange={onSetSharedChatMessages}
                      persona={sharedChatPersona}
                      onPersonaChange={onSetSharedChatPersona}
                      modelMode={sharedChatModelMode}
                      onModelModeChange={onSetSharedChatModelMode}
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
                      onApplyPatch={onApplyPatchFromDrawer}
                      onApplyAllPatches={onApplyBatchPatchesFromDrawer}
                      isBatchApplying={isBatchApplyingPatches}
                      onUndoLastPatch={onUndoBatchFromDrawer}
                      canUndo={canUndoBatchPatch}
                      onOpenBuilder={onOpenResumeBuilderFromCopilot}
                      externalPromptRequest={copilotExternalPrompt}
                    />
                  </Suspense>
                </PanelErrorBoundary>
              </div>
            </div>
          )}
        </>
      )}

      {isResumeBuilderOpen && (
        <PanelErrorBoundary compact title="ATS Resume Studio">
          <Suspense fallback={null}>
            <ResumeBuilderModal
              isOpen={isResumeBuilderOpen}
              onClose={onCloseResumeBuilder}
              rawResumeText={builderResumeText}
              jobDescription={jobDescription}
              analysisResult={result}
              initialSkillToFrame={selectedSkillToFrame}
              sharedResumeData={sharedResumeData}
              onSharedResumeDataChange={onSetSharedResumeData}
              sharedChatMessages={sharedChatMessages}
              onSharedChatMessagesChange={onSetSharedChatMessages}
              sharedPersona={sharedChatPersona}
              onSharedPersonaChange={onSetSharedChatPersona}
              sharedModelMode={sharedChatModelMode}
              onSharedModelModeChange={onSetSharedChatModelMode}
              pendingPatchToApply={pendingPatchToApply}
              onClearPendingPatch={onClearPendingPatch}
            />
          </Suspense>
        </PanelErrorBoundary>
      )}

      {isTraceDrawerOpen && (
        <PanelErrorBoundary compact title="Engine Trace Drawer">
          <Suspense fallback={null}>
            <EngineTraceDrawer
              isOpen={isTraceDrawerOpen}
              onClose={onCloseTraceDrawer}
              serverTraces={result?.futureIntelligence?.engineTrace || []}
              clientTraces={clientTraces}
              attestationDigest={result?.futureIntelligence?.attestation?.attestationDigest}
            />
          </Suspense>
        </PanelErrorBoundary>
      )}

      {result && (
        <Suspense fallback={null}>
          <FullReportPrintView ref={fullReportPrintRef} result={result} />
        </Suspense>
      )}
    </>
  );
};
