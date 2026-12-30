import React, { Suspense } from "react";
import { PanelErrorBoundary } from "./AppErrorBoundary";
import { lazyWithRetry } from "../utils/lazyWithRetry";
import type { AtsResumeData } from "../utils/docxExport";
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

export interface WorkspaceStudioOverlaysProps {
  result: AnalysisResult | null;
  fileName?: string;
  jobDescription: string;
  builderResumeText: string;
  candidateName: string;
  linkedinUrl: string;
  linkedInTrustScore: number | null;
  isPdfPreviewOpen: boolean;
  isResumeBuilderOpen: boolean;
  isTraceDrawerOpen: boolean;
  selectedSkillToFrame: string | null;
  sharedResumeData: AtsResumeData | null;
  sharedChatMessages: AtsChatMessage[];
  sharedChatPersona: AtsChatPersona;
  sharedChatModelMode: AtsChatModelMode;
  pendingPatchToApply: { patch: AtsResumePatch; messageId: string } | null;
  clientTraces: EngineTraceEntry[];
  fullReportPrintRef: React.RefObject<HTMLDivElement | null>;
  onClosePdfPreview: () => void;
  onCloseResumeBuilder: () => void;
  onCloseTraceDrawer: () => void;
  onSetSharedResumeData: React.Dispatch<React.SetStateAction<AtsResumeData | null>>;
  onSetSharedChatMessages: React.Dispatch<React.SetStateAction<AtsChatMessage[]>>;
  onSetSharedChatPersona: React.Dispatch<React.SetStateAction<AtsChatPersona>>;
  onSetSharedChatModelMode: React.Dispatch<React.SetStateAction<AtsChatModelMode>>;
  onClearPendingPatch: () => void;
}

export const WorkspaceStudioOverlays: React.FC<WorkspaceStudioOverlaysProps> = ({
  result,
  fileName,
  jobDescription,
  builderResumeText,
  candidateName,
  linkedinUrl,
  linkedInTrustScore,
  isPdfPreviewOpen,
  isResumeBuilderOpen,
  isTraceDrawerOpen,
  selectedSkillToFrame,
  sharedResumeData,
  sharedChatMessages,
  sharedChatPersona,
  sharedChatModelMode,
  pendingPatchToApply,
  clientTraces,
  fullReportPrintRef,
  onClosePdfPreview,
  onCloseResumeBuilder,
  onCloseTraceDrawer,
  onSetSharedResumeData,
  onSetSharedChatMessages,
  onSetSharedChatPersona,
  onSetSharedChatModelMode,
  onClearPendingPatch,
}) => (
  <>
    {isPdfPreviewOpen && (
      <PanelErrorBoundary compact title="PDF Export Preview">
        <Suspense fallback={null}>
          <PdfExportPreviewModal
            key="pdf-export-preview-modal"
            isOpen={isPdfPreviewOpen}
            onClose={onClosePdfPreview}
            result={result}
            fileName={fileName}
            linkedinUrl={linkedinUrl}
            linkedInTrustScore={linkedInTrustScore}
            candidateName={candidateName}
          />
        </Suspense>
      </PanelErrorBoundary>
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
