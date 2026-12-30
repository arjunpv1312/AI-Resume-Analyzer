import type React from "react";
import type { AnalysisHistoryItem } from "./SessionHistoryDrawer";
import type { AtsResumeData } from "../utils/docxExport";
import type {
  AnalysisResult,
  AtsChatMessage,
  AtsChatModelMode,
  AtsChatPersona,
  AtsResumePatch,
  EngineTraceEntry,
} from "../types";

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
