import React, { useEffect, useState } from "react";
import { serializeResumeDataToText } from "./useAtsScoreEngine";
import type { AtsResumeData } from "../utils/docxExport";
import { normalizeAnalysisResult } from "../utils/normalizeAnalysisResult";
import type { AnalysisHistoryItem } from "../components/SessionHistoryDrawer";
import type { HighlightData, StickyNoteData } from "../components/PdfAnnotatorPanel";
import type { AnalysisResult } from "../types";

export function compactHistoryForStorage(
  items: AnalysisHistoryItem[],
  maxItems = 30
): AnalysisHistoryItem[] {
  return items.slice(0, maxItems).map((item) => {
    const compactText =
      item.resumeTextSnapshot ||
      (item?.result?.atsMetadata?.rawText
        ? String(item.result.atsMetadata.rawText).slice(0, 3500)
        : undefined);
    if (!item?.result?.atsMetadata?.rawText) {
      return {
        ...item,
        resumeTextSnapshot: compactText,
      };
    }
    return {
      ...item,
      resumeTextSnapshot: compactText,
      result: {
        ...item.result,
        atsMetadata: { ...item.result.atsMetadata, rawText: undefined },
      },
    };
  });
}

function persistHistorySafely(items: AnalysisHistoryItem[]): void {
  const compacted = compactHistoryForStorage(items, 30);
  try {
    localStorage.setItem("resume_analysis_history", JSON.stringify(compacted));
  } catch {
    try {
      localStorage.setItem("resume_analysis_history", JSON.stringify(compacted.slice(0, 8)));
    } catch {
      // Ignore if localStorage is completely full
    }
  }
}

interface UseSessionHistoryParams {
  result: AnalysisResult | null;
  file: File | null;
  jobDescription: string;
  sharedResumeData: AtsResumeData | null;
  stickyNotes: StickyNoteData[];
  highlights: HighlightData[];
  pageSummaries: Record<number, string>;
  setResult: React.Dispatch<React.SetStateAction<AnalysisResult | null>>;
  setSharedResumeData: React.Dispatch<React.SetStateAction<AtsResumeData | null>>;
  setJobDescription: React.Dispatch<React.SetStateAction<string>>;
  setStickyNotes: React.Dispatch<React.SetStateAction<StickyNoteData[]>>;
  setHighlights: React.Dispatch<React.SetStateAction<HighlightData[]>>;
  setPageSummaries: React.Dispatch<React.SetStateAction<Record<number, string>>>;
  setSnapshotToast: React.Dispatch<React.SetStateAction<string | null>>;
}

export function useSessionHistory({
  result,
  file,
  jobDescription,
  sharedResumeData,
  stickyNotes,
  highlights,
  pageSummaries,
  setResult,
  setSharedResumeData,
  setJobDescription,
  setStickyNotes,
  setHighlights,
  setPageSummaries,
  setSnapshotToast,
}: UseSessionHistoryParams) {
  const [history, setHistory] = useState<AnalysisHistoryItem[]>([]);
  const [activeVersionId, setActiveVersionId] = useState<string | null>(null);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [editingVersionId, setEditingVersionId] = useState<string | null>(null);
  const [editVersionName, setEditVersionName] = useState("");

  useEffect(() => {
    const saved = localStorage.getItem("resume_analysis_history");
    if (saved) {
      try {
        if (saved.startsWith("U2FsdGVkX1")) {
          localStorage.removeItem("resume_analysis_history");
        } else {
          setHistory(JSON.parse(saved));
        }
      } catch (e) {
        console.error("Failed to load history", e);
        localStorage.removeItem("resume_analysis_history");
      }
    }
  }, []);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | undefined;
    if (result && file) {
      interval = setInterval(() => {
        try {
          const compactResult = result.atsMetadata?.rawText
            ? {
                ...result,
                atsMetadata: { ...result.atsMetadata, rawText: undefined },
              }
            : result;
          const autoSaveData = {
            result: compactResult,
            jobDescription,
            stickyNotes,
            highlights,
            pageSummaries,
            timestamp: new Date().toISOString(),
          };
          localStorage.setItem("resume_analysis_autosave", JSON.stringify(autoSaveData));
        } catch (storageErr) {
          console.warn("Auto-save skipped due to storage limit:", storageErr);
        }
      }, 30000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [result, file, jobDescription, stickyNotes, highlights, pageSummaries]);

  const renameHistoryItem = (id: string, newName: string) => {
    const updated = history.map((item) =>
      item.id === id ? { ...item, versionName: newName } : item
    );
    setHistory(updated);
    persistHistorySafely(updated);
    setEditingVersionId(null);
  };

  const saveToHistory = (
    newResult: AnalysisResult,
    currentFile: File,
    jd: string,
    resumeDataSnap: AtsResumeData | null = null,
    resumeTextSnap: string = ""
  ) => {
    const versionNum = history.length + 1;
    const rawTextForSnap = (
      resumeTextSnap ||
      (resumeDataSnap ? serializeResumeDataToText(resumeDataSnap) : "") ||
      newResult?.atsMetadata?.rawText ||
      newResult?.summary ||
      ""
    ).slice(0, 3500);

    const newItem: AnalysisHistoryItem = {
      id: `v_${Date.now()}_${Math.random().toString(36).substring(7)}`,
      date: new Date().toISOString(),
      fileName: currentFile ? currentFile.name : "Resume",
      versionName: `Draft ${versionNum}`,
      jobDescription: jd,
      resumeDataSnapshot: resumeDataSnap ? JSON.parse(JSON.stringify(resumeDataSnap)) : null,
      resumeTextSnapshot: rawTextForSnap,
      result: newResult,
      stickyNotes: JSON.parse(JSON.stringify(stickyNotes)),
      highlights: JSON.parse(JSON.stringify(highlights)),
      pageSummaries: JSON.parse(JSON.stringify(pageSummaries)),
    };

    setHistory((prev) => {
      const updated = [newItem, ...prev].slice(0, 30);
      persistHistorySafely(updated);
      return updated;
    });
    setActiveVersionId(newItem.id);
  };

  const restoreHistoryVersion = (target: AnalysisHistoryItem) => {
    const restoredNormalized = normalizeAnalysisResult(target.result) as AnalysisResult;
    if (target.resumeTextSnapshot) {
      restoredNormalized.atsMetadata = {
        ...(restoredNormalized.atsMetadata || {}),
        rawText: target.resumeTextSnapshot,
      };
    }
    setActiveVersionId(target.id);
    setResult(restoredNormalized);
    setSharedResumeData(
      target.resumeDataSnapshot
        ? JSON.parse(JSON.stringify(target.resumeDataSnapshot))
        : null
    );
    setJobDescription(target.jobDescription || "");
    setStickyNotes(target.stickyNotes ? JSON.parse(JSON.stringify(target.stickyNotes)) : []);
    setHighlights(target.highlights ? JSON.parse(JSON.stringify(target.highlights)) : []);
    setPageSummaries(target.pageSummaries ? JSON.parse(JSON.stringify(target.pageSummaries)) : {});
    setSnapshotToast(`Switched active draft to "${target.versionName || target.fileName}"`);
    setTimeout(() => setSnapshotToast(null), 3000);
  };

  const takeSnapshot = (customName?: string) => {
    if (!result) return;
    const versionNum = history.length + 1;
    const defaultName = (customName && customName.trim()) || `Draft ${versionNum}`;
    const currentFileName = file ? file.name : "Resume";
    const textSnap = (
      (sharedResumeData ? serializeResumeDataToText(sharedResumeData) : "") ||
      result?.atsMetadata?.rawText ||
      result?.summary ||
      ""
    ).slice(0, 3500);

    const newItem: AnalysisHistoryItem = {
      id: `v_${Date.now()}_${Math.random().toString(36).substring(7)}`,
      date: new Date().toISOString(),
      fileName: currentFileName,
      versionName: defaultName,
      jobDescription,
      resumeDataSnapshot: sharedResumeData ? JSON.parse(JSON.stringify(sharedResumeData)) : null,
      resumeTextSnapshot: textSnap,
      result,
      stickyNotes: JSON.parse(JSON.stringify(stickyNotes)),
      highlights: JSON.parse(JSON.stringify(highlights)),
      pageSummaries: JSON.parse(JSON.stringify(pageSummaries)),
    };

    setHistory((prev) => {
      const updated = [newItem, ...prev].slice(0, 30);
      persistHistorySafely(updated);
      return updated;
    });
    setActiveVersionId(newItem.id);

    setSnapshotToast(`Saved "${defaultName}" to session drafts`);
    setTimeout(() => setSnapshotToast(null), 3500);
  };

  const switchActiveVersion = (id: string) => {
    if (id === "__new__") {
      takeSnapshot();
      return;
    }
    const target = history.find((h) => h.id === id);
    if (target) {
      restoreHistoryVersion(target);
    }
  };

  const deleteFromHistory = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = history.filter((item) => item.id !== id);
    setHistory(updated);
    setCompareIds((prev) => prev.filter((cid) => cid !== id));
    persistHistorySafely(updated);
  };

  const toggleCompare = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setCompareIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((i) => i !== id);
      }
      if (prev.length >= 4) {
        return [...prev.slice(1), id];
      }
      return [...prev, id];
    });
  };

  const resetHistoryState = () => {
    setHistory([]);
    setActiveVersionId(null);
    setCompareIds([]);
    setEditingVersionId(null);
    setEditVersionName("");
  };

  return {
    history,
    activeVersionId,
    compareIds,
    setCompareIds,
    editingVersionId,
    editVersionName,
    setEditingVersionId,
    setEditVersionName,
    renameHistoryItem,
    saveToHistory,
    restoreHistoryVersion,
    switchActiveVersion,
    takeSnapshot,
    deleteFromHistory,
    toggleCompare,
    resetHistoryState,
  };
}
