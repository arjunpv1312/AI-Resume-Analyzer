import React, { useRef } from "react";
import { useSessionHistory } from "./hooks/useSessionHistory";
import { useResumeExports } from "./hooks/useResumeExports";
import { useResumeAnalysis } from "./hooks/useResumeAnalysis";
import { useBatchPatchWorkflow } from "./hooks/useBatchPatchWorkflow";
import { useWorkspacePersistence } from "./hooks/useWorkspacePersistence";
import { useExternalVerification } from "./hooks/useExternalVerification";
import { useAppWorkspaceState } from "./hooks/useAppWorkspaceState";
import {
  useWorkspaceOverlays,
  computeSafeKeywordAnchor,
  LINKEDIN_SHARE_COPY,
} from "./hooks/useWorkspaceOverlays";
import { StudioHeaderNav } from "./components/StudioHeaderNav";
import { PurgeAndGuideModals } from "./components/PurgeAndGuideModals";
import { WorkspaceDashboardHeader } from "./components/WorkspaceDashboardHeader";
import { WorkspaceTabsSection } from "./components/WorkspaceTabsSection";
import { WorkspaceOverlayHost } from "./components/WorkspaceOverlayHost";
import { AppLandingSection } from "./components/AppLandingSection";
import { AppFooter } from "./components/AppFooter";
import { purgeBrowserSessionStorage } from "./utils/sessionPrivacy";
import type { AtsResumePatch } from "./types";

export default function App() {
  const printRef = useRef<HTMLDivElement>(null);
  const fullReportPrintRef = useRef<HTMLDivElement>(null);

  const state = useAppWorkspaceState();
  const overlays = useWorkspaceOverlays();

  const persistence = useWorkspacePersistence({
    result: state.result,
    jobDescription: state.jobDescription,
    linkedinUrl: state.linkedinUrl,
    linkedinData: state.linkedinData,
    portfolioUrl: state.portfolioUrl,
    setResult: state.setResult,
    setJobDescription: state.setJobDescription,
    setLinkedinUrl: state.setLinkedinUrl,
    setLinkedinData: state.setLinkedinData,
    setPortfolioUrl: state.setPortfolioUrl,
    setLinkedInTrustScore: state.setLinkedInTrustScore,
    setLinkedInTrustReport: state.setLinkedInTrustReport,
  });

  const verification = useExternalVerification({
    result: state.result,
    file: state.file,
    jobDescription: state.jobDescription,
    linkedinUrl: state.linkedinUrl,
    linkedinData: state.linkedinData,
    portfolioUrl: state.portfolioUrl,
    setResult: state.setResult,
    setLinkedinUrl: state.setLinkedinUrl,
    setLinkedinData: state.setLinkedinData,
    setLinkedInTrustScore: state.setLinkedInTrustScore,
    setLinkedInTrustReport: state.setLinkedInTrustReport,
    setIsLinkedInVerificationModalOpen: overlays.setIsLinkedInVerificationModalOpen,
    setIsTrustScoreWalkthroughOpen: overlays.setIsTrustScoreWalkthroughOpen,
  });

  const sessionHistory = useSessionHistory({
    result: state.result,
    file: state.file,
    jobDescription: state.jobDescription,
    sharedResumeData: state.sharedResumeData,
    stickyNotes: state.stickyNotes,
    highlights: state.highlights,
    pageSummaries: state.pageSummaries,
    setResult: state.setResult,
    setSharedResumeData: state.setSharedResumeData,
    setJobDescription: state.setJobDescription,
    setStickyNotes: state.setStickyNotes,
    setHighlights: state.setHighlights,
    setPageSummaries: state.setPageSummaries,
    setSnapshotToast: state.setSnapshotToast,
  });

  const exportsFlow = useResumeExports({
    result: state.result,
    file: state.file,
    linkedinUrl: state.linkedinUrl,
    linkedInTrustScore: state.linkedInTrustScore,
    linkedInTrustReport: state.linkedInTrustReport,
    fullReportPrintRef,
    setError: state.setError,
  });

  const analysis = useResumeAnalysis({
    file: state.file,
    setFile: state.setFile,
    pastedResumeText: state.pastedResumeText,
    jobDescription: state.jobDescription,
    linkedinUrl: state.linkedinUrl,
    linkedinData: state.linkedinData,
    portfolioUrl: state.portfolioUrl,
    setError: state.setError,
    setResult: state.setResult,
    setSharedResumeData: state.setSharedResumeData,
    setPendingPatchToApply: state.setPendingPatchToApply,
    setSharedChatMessages: state.setSharedChatMessages,
    saveToHistory: sessionHistory.saveToHistory,
  });

  const batchPatch = useBatchPatchWorkflow({
    result: state.result,
    file: state.file,
    jobDescription: state.jobDescription,
    sharedResumeData: state.sharedResumeData,
    sharedChatMessages: state.sharedChatMessages,
    setSharedResumeData: state.setSharedResumeData,
    setResult: state.setResult,
    setSharedChatMessages: state.setSharedChatMessages,
    setSnapshotToast: state.setSnapshotToast,
  });

  const handleOpenBuilderForSkill = (skillName: string) => {
    state.setSelectedSkillToFrame(skillName);
    overlays.setIsResumeBuilderOpen(true);
  };

  const handleMissingKeywordClick = (keyword: string, e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    state.setSelectedMissingKeyword(keyword);
    state.setKeywordHelperAnchor(
      computeSafeKeywordAnchor(rect, window.innerWidth, window.scrollX, window.scrollY)
    );
  };

  const handleApplyPatchFromDrawer = (patch: AtsResumePatch, messageId: string) => {
    state.setPendingPatchToApply({ patch, messageId });
    overlays.setIsCopilotDrawerOpen(false);
    overlays.setIsResumeBuilderOpen(true);
  };

  const handleFixInCopilot = (prompt: string) => {
    state.setCopilotExternalPrompt({ id: Date.now(), prompt });
    overlays.setIsCopilotDrawerOpen(true);
  };

  const handleResetWorkspace = () => {
    state.setResult(null);
    state.setFile(null);
  };

  const purgeSession = () => {
    analysis.resetAnalysisLifecycle();
    purgeBrowserSessionStorage();
    state.resetCoreWorkspaceState();
    verification.resetVerificationState();
    sessionHistory.resetHistoryState();
    exportsFlow.resetExportState();
    batchPatch.resetBatchPatchState();
    persistence.setCheckedActionItems({});
    overlays.closeAllWorkspaceOverlays();
    overlays.triggerPurgeBanner();
  };

  const hasLinkedInConnected = Boolean(
    state.linkedinUrl.trim() ||
    state.linkedinData.trim() ||
    state.result?.linkedinComparison?.hasLinkedIn ||
    state.linkedInTrustScore !== null
  );

  return (
    <div className="min-h-screen">
      <div className="bg-gradient-body"></div>

      <StudioHeaderNav
        currentTheme={persistence.currentTheme}
        onThemeChange={persistence.setCurrentTheme}
        hasResult={Boolean(state.result)}
        historyCount={sessionHistory.history.length}
        isHistoryOpen={overlays.isHistoryOpen}
        onResetWorkspace={handleResetWorkspace}
        onOpenBuilder={() => overlays.setIsResumeBuilderOpen(true)}
        onOpenGuide={() => overlays.setIsGuideOpen(true)}
        onToggleHistory={() => overlays.setIsHistoryOpen(!overlays.isHistoryOpen)}
      />

      <main className="max-w-7xl mx-auto px-6 py-12">
        <PurgeAndGuideModals
          isGuideOpen={overlays.isGuideOpen}
          onCloseGuide={() => overlays.setIsGuideOpen(false)}
          isLinkedInModalOpen={overlays.isLinkedInModalOpen}
          onCloseLinkedInModal={() => overlays.setIsLinkedInModalOpen(false)}
          linkedinCopy={LINKEDIN_SHARE_COPY}
          copiedText={overlays.copiedText}
          onCopyLinkedInPost={overlays.copyToClipboard}
          isPurgePromptOpen={overlays.isPurgePromptOpen}
          onClosePurgePrompt={() => overlays.setIsPurgePromptOpen(false)}
          onConfirmPurge={purgeSession}
          isSessionPurged={overlays.isSessionPurged}
          snapshotToast={state.snapshotToast}
        />

        {!state.result ? (
          <AppLandingSection
            currentTheme={persistence.currentTheme}
            state={state}
            history={sessionHistory.history}
            compareIds={sessionHistory.compareIds}
            portfolioVerification={verification.portfolioVerification}
            setPortfolioVerification={verification.setPortfolioVerification}
            isVerifyingPortfolio={verification.isVerifyingPortfolio}
            isVerifyingLinkedInTrust={verification.isVerifyingLinkedInTrust}
            isAnalyzing={analysis.isAnalyzing}
            elapsedTime={analysis.elapsedTime}
            analysisStep={analysis.analysisStep}
            onExitCompare={() => sessionHistory.setCompareIds([])}
            onRestoreVersion={(item) => {
              sessionHistory.restoreHistoryVersion(item);
              sessionHistory.setCompareIds([]);
            }}
            onTakeSnapshot={() => sessionHistory.takeSnapshot()}
            onAnalyze={analysis.analyzeResume}
            onVerifyLinkedInTrust={verification.handleVerifyLinkedInTrust}
            onVerifyPortfolioLink={verification.handleVerifyPortfolioLink}
            onOpenConnectLinkedInModal={() => overlays.setIsConnectLinkedInModalOpen(true)}
            onOpenLinkedInVerificationModal={() => overlays.setIsLinkedInVerificationModalOpen(true)}
          />
        ) : (
          <div key="dashboard" className="space-y-8" ref={printRef}>
            <WorkspaceDashboardHeader
              result={state.result}
              file={state.file}
              history={sessionHistory.history}
              activeVersionId={sessionHistory.activeVersionId}
              hasLinkedInConnected={hasLinkedInConnected}
              linkedInTrustScore={state.linkedInTrustScore}
              isExecutiveMode={state.isExecutiveMode}
              isExportMenuOpen={overlays.isExportMenuOpen}
              onSelectScorecardSection={(sectionId, block) => {
                state.setActiveStudioTab("scorecard");
                overlays.scheduleScrollToSection(sectionId, block);
              }}
              onOpenConnectLinkedInModal={() => overlays.setIsConnectLinkedInModalOpen(true)}
              onSwitchActiveVersion={sessionHistory.switchActiveVersion}
              onTakeSnapshot={(draftName) => sessionHistory.takeSnapshot(draftName)}
              onOpenCompareDrafts={(ids) => {
                sessionHistory.setCompareIds(ids);
                overlays.setIsComparisonModalOpen(true);
              }}
              onOpenResumeBuilder={() => overlays.setIsResumeBuilderOpen(true)}
              onToggleExecutiveMode={() => state.setIsExecutiveMode(!state.isExecutiveMode)}
              onOpenTraceDrawer={() => overlays.setIsTraceDrawerOpen(true)}
              onToggleExportMenu={() => overlays.setIsExportMenuOpen((prev) => !prev)}
              onCloseExportMenu={() => overlays.setIsExportMenuOpen(false)}
              onOpenPdfPreview={() => overlays.setIsPdfPreviewOpen(true)}
              onPrintFullReport={exportsFlow.handleFullReportPdfPrint}
              onExportExcel={exportsFlow.exportToExcel}
              onExportCsv={exportsFlow.exportToCSV}
              onResetAnalysis={handleResetWorkspace}
              onFixInCopilot={handleFixInCopilot}
            />

            <WorkspaceTabsSection
              result={state.result}
              file={state.file}
              activeStudioTab={state.activeStudioTab}
              onSelectStudioTab={state.setActiveStudioTab}
              isExecutiveMode={state.isExecutiveMode}
              hasLinkedInConnected={hasLinkedInConnected}
              linkedinUrl={state.linkedinUrl}
              linkedinData={state.linkedinData}
              linkedInTrustScore={state.linkedInTrustScore}
              linkedInTrustReport={state.linkedInTrustReport}
              isVerifyingLinkedInTrust={verification.isVerifyingLinkedInTrust}
              linkedInSubView={state.linkedInSubView}
              onSetLinkedInSubView={state.setLinkedInSubView}
              isDownloadingNetworkDossier={exportsFlow.isDownloadingNetworkDossier}
              networkDossierSuccess={exportsFlow.networkDossierSuccess}
              jobDescription={state.jobDescription}
              skillVisualizationMode={state.skillVisualizationMode}
              onSetSkillVisualizationMode={state.setSkillVisualizationMode}
              skillSearchQuery={state.skillSearchQuery}
              onSetSkillSearchQuery={state.setSkillSearchQuery}
              skillStatusFilter={state.skillStatusFilter}
              onSetSkillStatusFilter={state.setSkillStatusFilter}
              checkedActionItems={persistence.checkedActionItems}
              onToggleActionItem={persistence.toggleActionItem}
              selectedRecommendation={analysis.selectedRecommendation}
              recommendationDetail={analysis.recommendationDetail}
              isGeneratingRecDetail={analysis.isGeneratingRecDetail}
              onExpandRecommendation={analysis.handleExpandRecommendation}
              onOpenResumeBuilder={() => overlays.setIsResumeBuilderOpen(true)}
              onPrintFullReport={exportsFlow.handleFullReportPdfPrint}
              onOpenPdfPreview={() => overlays.setIsPdfPreviewOpen(true)}
              onExportExcel={exportsFlow.exportToExcel}
              onOpenConnectLinkedInModal={() => overlays.setIsConnectLinkedInModalOpen(true)}
              onOpenLinkedInVerificationModal={() => overlays.setIsLinkedInVerificationModalOpen(true)}
              onOpenShareTrustScore={() => overlays.setIsShareTrustScoreOpen(true)}
              onOpenWalkthrough={() => overlays.setIsTrustScoreWalkthroughOpen(true)}
              onVerifyLinkedInTrust={verification.handleVerifyLinkedInTrust}
              onDownloadNetworkDossier={exportsFlow.handleDownloadNetworkDossier}
              onMissingSkillClick={handleOpenBuilderForSkill}
              onMissingKeywordClick={handleMissingKeywordClick}
              onAnalysisUpdated={state.setResult}
              onFixInCopilot={handleFixInCopilot}
              onOpenTraceDrawer={() => overlays.setIsTraceDrawerOpen(true)}
            />
          </div>
        )}
      </main>

      <AppFooter onOpenPurgePrompt={() => overlays.setIsPurgePromptOpen(true)} />

      <WorkspaceOverlayHost
        result={state.result}
        file={state.file}
        jobDescription={state.jobDescription}
        linkedinUrl={state.linkedinUrl}
        linkedinData={state.linkedinData}
        linkedInTrustScore={state.linkedInTrustScore}
        linkedInTrustReport={state.linkedInTrustReport}
        history={sessionHistory.history}
        compareIds={sessionHistory.compareIds}
        editingVersionId={sessionHistory.editingVersionId}
        editVersionName={sessionHistory.editVersionName}
        isHistoryOpen={overlays.isHistoryOpen}
        isConnectLinkedInModalOpen={overlays.isConnectLinkedInModalOpen}
        isLinkedInVerificationModalOpen={overlays.isLinkedInVerificationModalOpen}
        isComparisonModalOpen={overlays.isComparisonModalOpen}
        isShareTrustScoreOpen={overlays.isShareTrustScoreOpen}
        isTrustScoreWalkthroughOpen={overlays.isTrustScoreWalkthroughOpen}
        isPdfPreviewOpen={overlays.isPdfPreviewOpen}
        selectedMissingKeyword={state.selectedMissingKeyword}
        keywordHelperAnchor={state.keywordHelperAnchor}
        isResumeBuilderOpen={overlays.isResumeBuilderOpen}
        isCopilotDrawerOpen={overlays.isCopilotDrawerOpen}
        isTraceDrawerOpen={overlays.isTraceDrawerOpen}
        selectedSkillToFrame={state.selectedSkillToFrame}
        sharedResumeData={state.sharedResumeData}
        sharedChatMessages={state.sharedChatMessages}
        sharedChatPersona={state.sharedChatPersona}
        sharedChatModelMode={state.sharedChatModelMode}
        pendingPatchToApply={state.pendingPatchToApply}
        copilotExternalPrompt={state.copilotExternalPrompt}
        isBatchApplyingPatches={batchPatch.isBatchApplyingPatches}
        canUndoBatchPatch={Boolean(batchPatch.batchUndoSnapshot)}
        clientTraces={analysis.clientTraces}
        fullReportPrintRef={fullReportPrintRef}
        onCloseConnectLinkedInModal={() => overlays.setIsConnectLinkedInModalOpen(false)}
        onCloseLinkedInVerificationModal={() => overlays.setIsLinkedInVerificationModalOpen(false)}
        onCloseComparisonModal={() => overlays.setIsComparisonModalOpen(false)}
        onCloseShareTrustScore={() => overlays.setIsShareTrustScoreOpen(false)}
        onOpenShareTrustScore={() => overlays.setIsShareTrustScoreOpen(true)}
        onCloseTrustScoreWalkthrough={() => overlays.setIsTrustScoreWalkthroughOpen(false)}
        onOpenTrustScoreWalkthrough={() => overlays.setIsTrustScoreWalkthroughOpen(true)}
        onClosePdfPreview={() => overlays.setIsPdfPreviewOpen(false)}
        onClearMissingKeyword={() => state.setSelectedMissingKeyword(null)}
        onOpenBuilderForSkill={handleOpenBuilderForSkill}
        onCloseHistory={() => overlays.setIsHistoryOpen(false)}
        onSetEditingVersionId={sessionHistory.setEditingVersionId}
        onSetEditVersionName={sessionHistory.setEditVersionName}
        onRenameHistoryItem={sessionHistory.renameHistoryItem}
        onTakeSnapshot={() => sessionHistory.takeSnapshot()}
        onRestoreHistoryVersion={(item) => sessionHistory.restoreHistoryVersion(item)}
        onToggleCompare={sessionHistory.toggleCompare}
        onDeleteHistoryItem={sessionHistory.deleteFromHistory}
        onOpenComparisonModal={() => overlays.setIsComparisonModalOpen(true)}
        onToggleCopilotDrawer={() => overlays.setIsCopilotDrawerOpen((prev) => !prev)}
        onCloseCopilotDrawer={() => overlays.setIsCopilotDrawerOpen(false)}
        onCloseResumeBuilder={() => overlays.setIsResumeBuilderOpen(false)}
        onOpenResumeBuilderFromCopilot={() => {
          overlays.setIsCopilotDrawerOpen(false);
          overlays.setIsResumeBuilderOpen(true);
        }}
        onCloseTraceDrawer={() => overlays.setIsTraceDrawerOpen(false)}
        onSetSharedResumeData={state.setSharedResumeData}
        onSetSharedChatMessages={state.setSharedChatMessages}
        onSetSharedChatPersona={state.setSharedChatPersona}
        onSetSharedChatModelMode={state.setSharedChatModelMode}
        onClearPendingPatch={() => state.setPendingPatchToApply(null)}
        onApplyPatchFromDrawer={handleApplyPatchFromDrawer}
        onApplyBatchPatchesFromDrawer={batchPatch.handleApplyBatchPatchesFromDrawer}
        onUndoBatchFromDrawer={batchPatch.handleUndoBatchFromDrawer}
        onLinkedInVerificationComplete={verification.handleLinkedInVerificationComplete}
        onLinkedInSave={verification.handleLinkedInSave}
        onLinkedInDisconnect={verification.handleLinkedInDisconnect}
        onSaveVerifiedLinkedInData={verification.handleSaveVerifiedLinkedInData}
      />
    </div>
  );
}
