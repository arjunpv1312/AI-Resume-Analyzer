import React, { Suspense, useEffect } from "react";
import { Bot, Wand2, X } from "lucide-react";
import { PanelErrorBoundary } from "./AppErrorBoundary";
import { LazyPanelFallback } from "./WorkspaceTabsSection";
import { WorkspaceLinkedInModals } from "./WorkspaceLinkedInModals";
import { WorkspaceStudioOverlays } from "./WorkspaceStudioOverlays";
import type { WorkspaceOverlayHostProps } from "./workspaceOverlayTypes";
import { lazyWithRetry } from "../utils/lazyWithRetry";

export type { WorkspaceOverlayHostProps } from "./workspaceOverlayTypes";

const SessionHistoryDrawer = lazyWithRetry(() =>
  import("./SessionHistoryDrawer").then((m) => ({
    default: m.SessionHistoryDrawer,
  }))
);
const AtsCopilotChat = lazyWithRetry(() =>
  import("./AtsCopilotChat").then((m) => ({ default: m.AtsCopilotChat }))
);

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

      <WorkspaceStudioOverlays
        result={result}
        fileName={file?.name}
        jobDescription={jobDescription}
        builderResumeText={builderResumeText}
        candidateName={candidateName}
        linkedinUrl={linkedinUrl}
        linkedInTrustScore={linkedInTrustScore}
        isPdfPreviewOpen={isPdfPreviewOpen}
        isResumeBuilderOpen={isResumeBuilderOpen}
        isTraceDrawerOpen={isTraceDrawerOpen}
        selectedSkillToFrame={selectedSkillToFrame}
        sharedResumeData={sharedResumeData}
        sharedChatMessages={sharedChatMessages}
        sharedChatPersona={sharedChatPersona}
        sharedChatModelMode={sharedChatModelMode}
        pendingPatchToApply={pendingPatchToApply}
        clientTraces={clientTraces}
        fullReportPrintRef={fullReportPrintRef}
        onClosePdfPreview={onClosePdfPreview}
        onCloseResumeBuilder={onCloseResumeBuilder}
        onCloseTraceDrawer={onCloseTraceDrawer}
        onSetSharedResumeData={onSetSharedResumeData}
        onSetSharedChatMessages={onSetSharedChatMessages}
        onSetSharedChatPersona={onSetSharedChatPersona}
        onSetSharedChatModelMode={onSetSharedChatModelMode}
        onClearPendingPatch={onClearPendingPatch}
      />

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
    </>
  );
};
