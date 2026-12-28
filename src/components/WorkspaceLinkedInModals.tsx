import React, { Suspense } from "react";
import { PanelErrorBoundary } from "./AppErrorBoundary";
import type { AnalysisHistoryItem } from "./SessionHistoryDrawer";
import type { AnalysisResult } from "../types";
import { lazyWithRetry } from "../utils/lazyWithRetry";

const ConnectLinkedInModal = lazyWithRetry(() =>
  import("./ConnectLinkedInModal").then((m) => ({
    default: m.ConnectLinkedInModal,
  }))
);
const LinkedInVerificationModal = lazyWithRetry(() =>
  import("./LinkedInVerificationModal").then((m) => ({
    default: m.LinkedInVerificationModal,
  }))
);
const HistoryComparisonModal = lazyWithRetry(() =>
  import("./HistoryComparisonModal").then((m) => ({
    default: m.HistoryComparisonModal,
  }))
);
const ShareTrustScoreModal = lazyWithRetry(() =>
  import("./ShareTrustScoreModal").then((m) => ({
    default: m.ShareTrustScoreModal,
  }))
);
const TrustScoreWalkthroughTooltip = lazyWithRetry(() =>
  import("./TrustScoreWalkthroughTooltip").then((m) => ({
    default: m.TrustScoreWalkthroughTooltip,
  }))
);
const MissingKeywordHelper = lazyWithRetry(() =>
  import("./MissingKeywordHelper").then((m) => ({
    default: m.MissingKeywordHelper,
  }))
);

export interface WorkspaceLinkedInModalsProps {
  result: AnalysisResult | null;
  resumeContextText: string;
  candidateName: string;
  linkedinUrl: string;
  linkedinData: string;
  linkedInTrustScore: number | null;
  linkedInTrustReport: any | null;
  history: AnalysisHistoryItem[];
  compareIds: string[];
  isConnectLinkedInModalOpen: boolean;
  isLinkedInVerificationModalOpen: boolean;
  isComparisonModalOpen: boolean;
  isShareTrustScoreOpen: boolean;
  isTrustScoreWalkthroughOpen: boolean;
  selectedMissingKeyword: string | null;
  keywordHelperAnchor: { top: number; left: number } | null;
  onCloseConnectLinkedInModal: () => void;
  onCloseLinkedInVerificationModal: () => void;
  onCloseComparisonModal: () => void;
  onCloseShareTrustScore: () => void;
  onOpenShareTrustScore: () => void;
  onCloseTrustScoreWalkthrough: () => void;
  onOpenTrustScoreWalkthrough: () => void;
  onClearMissingKeyword: () => void;
  onOpenBuilderForSkill: (skillName: string) => void;
  onRestoreHistoryVersion: (item: AnalysisHistoryItem) => void;
  onLinkedInVerificationComplete: (score: number, report?: any) => void;
  onLinkedInSave: (
    newUrl: string,
    newData?: string,
    verifiedScore?: number
  ) => void;
  onLinkedInDisconnect: () => void;
  onSaveVerifiedLinkedInData: (
    url: string,
    data: string,
    trustScore: number
  ) => void;
}

export const WorkspaceLinkedInModals: React.FC<WorkspaceLinkedInModalsProps> = ({
  result,
  resumeContextText,
  candidateName,
  linkedinUrl,
  linkedinData,
  linkedInTrustScore,
  linkedInTrustReport,
  history,
  compareIds,
  isConnectLinkedInModalOpen,
  isLinkedInVerificationModalOpen,
  isComparisonModalOpen,
  isShareTrustScoreOpen,
  isTrustScoreWalkthroughOpen,
  selectedMissingKeyword,
  keywordHelperAnchor,
  onCloseConnectLinkedInModal,
  onCloseLinkedInVerificationModal,
  onCloseComparisonModal,
  onCloseShareTrustScore,
  onOpenShareTrustScore,
  onCloseTrustScoreWalkthrough,
  onOpenTrustScoreWalkthrough,
  onClearMissingKeyword,
  onOpenBuilderForSkill,
  onRestoreHistoryVersion,
  onLinkedInVerificationComplete,
  onLinkedInSave,
  onLinkedInDisconnect,
  onSaveVerifiedLinkedInData,
}) => {
  return (
    <>
      {isConnectLinkedInModalOpen && (
        <PanelErrorBoundary compact title="Connect LinkedIn Modal">
          <Suspense fallback={null}>
            <ConnectLinkedInModal
              key="connect-linkedin-modal"
              isOpen={isConnectLinkedInModalOpen}
              onClose={onCloseConnectLinkedInModal}
              linkedinUrl={linkedinUrl}
              linkedinData={linkedinData}
              resumeContext={resumeContextText}
              resumeData={result}
              initialTrustScore={linkedInTrustScore}
              onOpenWalkthrough={() => {
                onCloseConnectLinkedInModal();
                setTimeout(() => {
                  onOpenTrustScoreWalkthrough();
                }, 300);
              }}
              onVerificationComplete={onLinkedInVerificationComplete}
              onSave={onLinkedInSave}
              onDisconnect={onLinkedInDisconnect}
            />
          </Suspense>
        </PanelErrorBoundary>
      )}

      {isLinkedInVerificationModalOpen && (
        <PanelErrorBoundary compact title="LinkedIn Verification Modal">
          <Suspense fallback={null}>
            <LinkedInVerificationModal
              key="linkedin-verification-modal"
              isOpen={isLinkedInVerificationModalOpen}
              onClose={onCloseLinkedInVerificationModal}
              resumeData={result}
              resumeText={resumeContextText}
              initialLinkedinUrl={linkedinUrl}
              initialLinkedinData={linkedinData}
              onSaveVerifiedData={onSaveVerifiedLinkedInData}
            />
          </Suspense>
        </PanelErrorBoundary>
      )}

      {isComparisonModalOpen && (
        <PanelErrorBoundary compact title="Version Comparison Modal">
          <Suspense fallback={null}>
            <HistoryComparisonModal
              key="history-comparison-modal"
              isOpen={isComparisonModalOpen}
              onClose={onCloseComparisonModal}
              history={history}
              initialCompareIds={compareIds}
              onLoadVersion={(item) => {
                onRestoreHistoryVersion(item as AnalysisHistoryItem);
                onCloseComparisonModal();
              }}
            />
          </Suspense>
        </PanelErrorBoundary>
      )}

      {isShareTrustScoreOpen && (
        <PanelErrorBoundary compact title="Share Trust Score Modal">
          <Suspense fallback={null}>
            <ShareTrustScoreModal
              key="share-trust-score-modal"
              isOpen={isShareTrustScoreOpen}
              onClose={onCloseShareTrustScore}
              credibilityScore={linkedInTrustScore}
              credibilityTier={linkedInTrustReport?.credibilityTier}
              linkedinUrl={linkedinUrl}
              candidateName={candidateName}
              targetRole={
                result?.careerPath?.topRole || "Senior Technology Leader"
              }
              trustFactors={linkedInTrustReport?.trustFactors}
            />
          </Suspense>
        </PanelErrorBoundary>
      )}

      {isTrustScoreWalkthroughOpen && (
        <PanelErrorBoundary compact title="Trust Score Walkthrough">
          <Suspense fallback={null}>
            <TrustScoreWalkthroughTooltip
              key="trust-score-walkthrough-tooltip"
              isOpen={isTrustScoreWalkthroughOpen}
              onClose={onCloseTrustScoreWalkthrough}
              onOpenShareModal={onOpenShareTrustScore}
              credibilityScore={linkedInTrustScore}
              credibilityTier={linkedInTrustReport?.credibilityTier}
              candidateName={candidateName}
              targetRole={result?.careerPath?.topRole || "Executive Leadership"}
            />
          </Suspense>
        </PanelErrorBoundary>
      )}

      {selectedMissingKeyword && (
        <PanelErrorBoundary compact title="Missing Keyword Helper">
          <Suspense fallback={null}>
            <MissingKeywordHelper
              key="missing-keyword-helper"
              keyword={selectedMissingKeyword}
              targetRole={result?.targetRole || "Software Engineer"}
              foundSkills={result?.foundSkills || []}
              existingOptimization={result?.atsAnalysis?.keywordOptimizations?.find(
                (o) =>
                  o.keyword.toLowerCase() ===
                  selectedMissingKeyword?.toLowerCase()
              )}
              anchorPosition={keywordHelperAnchor}
              onClose={onClearMissingKeyword}
              onOpenResumeBuilder={(kw) => {
                onOpenBuilderForSkill(kw);
                onClearMissingKeyword();
              }}
            />
          </Suspense>
        </PanelErrorBoundary>
      )}
    </>
  );
};
