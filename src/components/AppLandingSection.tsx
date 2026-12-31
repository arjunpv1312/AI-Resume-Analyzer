import React, { lazy, Suspense } from "react";
import { LandingWorkspace } from "./LandingWorkspace";
import { LazyPanelFallback } from "./WorkspaceTabsSection";
import type { AnalysisHistoryItem } from "./SessionHistoryDrawer";
import type { PortfolioVerificationState } from "./LandingWorkspace";
import type { useAppWorkspaceState } from "../hooks/useAppWorkspaceState";

const DeltaComparisonOverlay = lazy(() =>
  import("./DeltaComparisonOverlay").then((m) => ({
    default: m.DeltaComparisonOverlay,
  }))
);

export interface AppLandingSectionProps {
  currentTheme: string;
  state: ReturnType<typeof useAppWorkspaceState>;
  history: AnalysisHistoryItem[];
  compareIds: string[];
  portfolioVerification: PortfolioVerificationState | null;
  setPortfolioVerification: React.Dispatch<React.SetStateAction<PortfolioVerificationState | null>>;
  isVerifyingPortfolio: boolean;
  isVerifyingLinkedInTrust: boolean;
  isAnalyzing: boolean;
  elapsedTime: number;
  analysisStep: string;
  onExitCompare: () => void;
  onRestoreVersion: (item: AnalysisHistoryItem) => void;
  onTakeSnapshot: () => void;
  onAnalyze: () => void;
  onVerifyLinkedInTrust: (customUrl?: string, customData?: string) => void;
  onVerifyPortfolioLink: (customUrl?: string) => void;
  onOpenConnectLinkedInModal: () => void;
  onOpenLinkedInVerificationModal: () => void;
}

export const AppLandingSection: React.FC<AppLandingSectionProps> = ({
  currentTheme,
  state,
  history,
  compareIds,
  portfolioVerification,
  setPortfolioVerification,
  isVerifyingPortfolio,
  isVerifyingLinkedInTrust,
  isAnalyzing,
  elapsedTime,
  analysisStep,
  onExitCompare,
  onRestoreVersion,
  onTakeSnapshot,
  onAnalyze,
  onVerifyLinkedInTrust,
  onVerifyPortfolioLink,
  onOpenConnectLinkedInModal,
  onOpenLinkedInVerificationModal,
}) => (
  <>
    {compareIds.length >= 2 && (
      <Suspense fallback={<LazyPanelFallback />}>
        <DeltaComparisonOverlay
          compareIds={compareIds}
          history={history}
          onExit={onExitCompare}
          onRestoreVersion={onRestoreVersion}
        />
      </Suspense>
    )}

    <LandingWorkspace
      currentTheme={currentTheme}
      file={state.file}
      setFile={state.setFile}
      resumeInputMode={state.resumeInputMode}
      setResumeInputMode={state.setResumeInputMode}
      pastedResumeText={state.pastedResumeText}
      setPastedResumeText={state.setPastedResumeText}
      jobDescription={state.jobDescription}
      setJobDescription={state.setJobDescription}
      linkedinUrl={state.linkedinUrl}
      setLinkedinUrl={state.setLinkedinUrl}
      setLinkedinData={state.setLinkedinData}
      linkedInTrustScore={state.linkedInTrustScore}
      setLinkedInTrustScore={state.setLinkedInTrustScore}
      linkedInTrustReport={state.linkedInTrustReport}
      setLinkedInTrustReport={state.setLinkedInTrustReport}
      isVerifyingLinkedInTrust={isVerifyingLinkedInTrust}
      portfolioUrl={state.portfolioUrl}
      setPortfolioUrl={state.setPortfolioUrl}
      portfolioVerification={portfolioVerification}
      setPortfolioVerification={setPortfolioVerification}
      isVerifyingPortfolio={isVerifyingPortfolio}
      isAnalyzing={isAnalyzing}
      elapsedTime={elapsedTime}
      analysisStep={analysisStep}
      error={state.error}
      setError={state.setError}
      getRootProps={state.dropzone.getRootProps}
      getInputProps={state.dropzone.getInputProps}
      isDragActive={state.dropzone.isDragActive}
      isDragReject={state.dropzone.isDragReject}
      stickyNotes={state.stickyNotes}
      setStickyNotes={state.setStickyNotes}
      highlights={state.highlights}
      setHighlights={state.setHighlights}
      pageSummaries={state.pageSummaries}
      setPageSummaries={state.setPageSummaries}
      result={state.result}
      onTakeSnapshot={onTakeSnapshot}
      onAnalyze={onAnalyze}
      onVerifyLinkedInTrust={onVerifyLinkedInTrust}
      onVerifyPortfolioLink={onVerifyPortfolioLink}
      onOpenConnectLinkedInModal={onOpenConnectLinkedInModal}
      onOpenLinkedInVerificationModal={onOpenLinkedInVerificationModal}
    />
  </>
);
