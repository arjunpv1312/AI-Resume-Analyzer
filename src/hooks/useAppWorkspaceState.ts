import { useState, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import type { AtsResumeData } from "../utils/docxExport";
import type { StudioTabId } from "../components/WorkspaceTabsSection";
import type { StickyNoteData, HighlightData } from "../components/PdfAnnotatorPanel";
import { createInitialCopilotMessages } from "./useWorkspaceOverlays";
import type {
  AnalysisResult,
  AtsChatMessage,
  AtsChatModelMode,
  AtsChatPersona,
  AtsResumePatch,
} from "../types";

export function useAppWorkspaceState() {
  const [selectedSkillToFrame, setSelectedSkillToFrame] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [resumeInputMode, setResumeInputMode] = useState<"file" | "paste">("file");
  const [pastedResumeText, setPastedResumeText] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [linkedinData, setLinkedinData] = useState("");
  const [portfolioUrl, setPortfolioUrl] = useState("");
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeStudioTab, setActiveStudioTab] = useState<StudioTabId>("scorecard");
  const [skillSearchQuery, setSkillSearchQuery] = useState("");
  const [skillStatusFilter, setSkillStatusFilter] = useState<"all" | "matched" | "missing">("all");
  const [linkedInTrustScore, setLinkedInTrustScore] = useState<number | null>(null);
  const [linkedInTrustReport, setLinkedInTrustReport] = useState<any | null>(null);
  const [skillVisualizationMode, setSkillVisualizationMode] = useState<"network" | "cloud">("cloud");
  const [linkedInSubView, setLinkedInSubView] = useState<"network" | "trust">("trust");
  const [selectedMissingKeyword, setSelectedMissingKeyword] = useState<string | null>(null);
  const [keywordHelperAnchor, setKeywordHelperAnchor] = useState<{ top: number; left: number } | null>(null);
  const [pageSummaries, setPageSummaries] = useState<Record<number, string>>({});
  const [stickyNotes, setStickyNotes] = useState<StickyNoteData[]>([]);
  const [highlights, setHighlights] = useState<HighlightData[]>([]);
  const [snapshotToast, setSnapshotToast] = useState<string | null>(null);
  const [sharedResumeData, setSharedResumeData] = useState<AtsResumeData | null>(null);
  const [sharedChatMessages, setSharedChatMessages] = useState<AtsChatMessage[]>(
    createInitialCopilotMessages
  );
  const [sharedChatPersona, setSharedChatPersona] = useState<AtsChatPersona>("scanner");
  const [sharedChatModelMode, setSharedChatModelMode] = useState<AtsChatModelMode>("auto");
  const [pendingPatchToApply, setPendingPatchToApply] = useState<{
    patch: AtsResumePatch;
    messageId: string;
  } | null>(null);
  const [copilotExternalPrompt, setCopilotExternalPrompt] = useState<{
    id: number;
    prompt: string;
  } | null>(null);
  const [isExecutiveMode, setIsExecutiveMode] = useState(false);

  const onDrop = useCallback((acceptedFiles: File[], fileRejections: any[]) => {
    if (fileRejections.length > 0) {
      setError(
        "Unsupported file format or file too large. Please upload a PDF, DOCX, or TXT file."
      );
      return;
    }
    if (acceptedFiles.length > 0) {
      setFile(acceptedFiles[0]);
      setError(null);
    }
  }, []);

  const dropzone = useDropzone({
    onDrop,
    accept: {
      "application/pdf": [".pdf"],
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"],
      "text/plain": [".txt"],
    },
    multiple: false,
  });

  const resetCoreWorkspaceState = () => {
    setFile(null);
    setPastedResumeText("");
    setResumeInputMode("file");
    setResult(null);
    setJobDescription("");
    setLinkedinUrl("");
    setLinkedinData("");
    setLinkedInTrustScore(null);
    setLinkedInTrustReport(null);
    setPortfolioUrl("");
    setStickyNotes([]);
    setHighlights([]);
    setPageSummaries({});
    setError(null);
    setSharedResumeData(null);
    setSharedChatMessages(createInitialCopilotMessages());
    setPendingPatchToApply(null);
    setCopilotExternalPrompt(null);
    setSelectedMissingKeyword(null);
    setKeywordHelperAnchor(null);
    setSelectedSkillToFrame(null);
    setSkillSearchQuery("");
    setSkillStatusFilter("all");
    setActiveStudioTab("scorecard");
  };

  return {
    selectedSkillToFrame, setSelectedSkillToFrame,
    file, setFile,
    resumeInputMode, setResumeInputMode,
    pastedResumeText, setPastedResumeText,
    jobDescription, setJobDescription,
    linkedinUrl, setLinkedinUrl,
    linkedinData, setLinkedinData,
    portfolioUrl, setPortfolioUrl,
    result, setResult,
    error, setError,
    activeStudioTab, setActiveStudioTab,
    skillSearchQuery, setSkillSearchQuery,
    skillStatusFilter, setSkillStatusFilter,
    linkedInTrustScore, setLinkedInTrustScore,
    linkedInTrustReport, setLinkedInTrustReport,
    skillVisualizationMode, setSkillVisualizationMode,
    linkedInSubView, setLinkedInSubView,
    selectedMissingKeyword, setSelectedMissingKeyword,
    keywordHelperAnchor, setKeywordHelperAnchor,
    pageSummaries, setPageSummaries,
    stickyNotes, setStickyNotes,
    highlights, setHighlights,
    snapshotToast, setSnapshotToast,
    sharedResumeData, setSharedResumeData,
    sharedChatMessages, setSharedChatMessages,
    sharedChatPersona, setSharedChatPersona,
    sharedChatModelMode, setSharedChatModelMode,
    pendingPatchToApply, setPendingPatchToApply,
    copilotExternalPrompt, setCopilotExternalPrompt,
    isExecutiveMode, setIsExecutiveMode,
    dropzone,
    resetCoreWorkspaceState,
  };
}
