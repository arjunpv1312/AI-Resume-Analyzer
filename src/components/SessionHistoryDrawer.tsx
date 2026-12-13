import React, { useEffect } from "react";
import {
  BookmarkPlus,
  Check,
  Edit2,
  Highlighter,
  Info,
  Layers,
  StickyNote,
  Target,
  Trash2,
  X,
} from "lucide-react";
import { AnalysisResult } from "../types";
import type { AtsResumeData } from "../utils/docxExport";
import type { HighlightData, StickyNoteData } from "./PdfAnnotatorPanel";

export interface AnalysisHistoryItem {
  id: string;
  date: string;
  fileName: string;
  versionName?: string;
  jobDescription?: string;
  resumeDataSnapshot?: AtsResumeData | null;
  resumeTextSnapshot?: string;
  result: AnalysisResult;
  stickyNotes?: StickyNoteData[];
  highlights?: HighlightData[];
  pageSummaries?: Record<number, string>;
}

interface SessionHistoryDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  hasActiveResult: boolean;
  history: AnalysisHistoryItem[];
  compareIds: string[];
  editingVersionId: string | null;
  editVersionName: string;
  onSetEditingVersionId: (id: string | null) => void;
  onSetEditVersionName: (name: string) => void;
  onRenameItem: (id: string, name: string) => void;
  onTakeSnapshot: () => void;
  onRestoreVersion: (item: AnalysisHistoryItem) => void;
  onToggleCompare: (id: string, e: React.MouseEvent) => void;
  onDeleteItem: (id: string, e: React.MouseEvent) => void;
  onOpenComparisonModal: () => void;
}

export function SessionHistoryDrawer({
  isOpen,
  onClose,
  hasActiveResult,
  history,
  compareIds,
  editingVersionId,
  editVersionName,
  onSetEditingVersionId,
  onSetEditVersionName,
  onRenameItem,
  onTakeSnapshot,
  onRestoreVersion,
  onToggleCompare,
  onDeleteItem,
  onOpenComparisonModal,
}: SessionHistoryDrawerProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && editingVersionId === null) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, editingVersionId, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="history-drawer-title"
      className="fixed inset-y-0 right-0 w-96 max-w-full bg-white/95 dark:bg-[#09090b]/95 backdrop-blur-3xl border-l border-zinc-200 dark:border-zinc-800 z-[60] shadow-2xl p-6 overflow-y-auto"
    >
      <div className="flex items-center justify-between mb-6">
        <h3
          id="history-drawer-title"
          className="text-sm font-black text-zinc-950 dark:text-white uppercase tracking-widest flex items-center gap-2"
        >
          <Layers className="h-4 w-4 text-violet-600 dark:text-violet-400" aria-hidden="true" />
          Analysis Archive
        </h3>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close History Drawer"
          className="text-zinc-500 hover:text-zinc-950 dark:hover:text-white transition-colors cursor-pointer"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {hasActiveResult && (
        <button
          type="button"
          onClick={onTakeSnapshot}
          className="w-full mb-6 py-2.5 px-3 rounded-xl bg-violet-700 hover:bg-violet-600 text-white font-extrabold text-xs uppercase tracking-wider transition-colors duration-150 flex items-center justify-center gap-2 shadow-sm cursor-pointer"
        >
          <BookmarkPlus className="w-4 h-4" />
          Save Current Draft Snapshot
        </button>
      )}

      {history.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center text-zinc-500">
          <Info className="h-12 w-12 mb-4 opacity-25" />
          <p className="text-[10px] font-black uppercase tracking-widest">
            No saved drafts in session history
          </p>
        </div>
      ) : (
        <div className="relative pl-6 space-y-6 before:absolute before:inset-y-0 before:left-[11px] before:w-px before:bg-gradient-to-b before:from-violet-600/50 before:to-transparent">
          {history.map((item, mapIdx) => (
            <div
              key={`${item.id}-${mapIdx}`}
              role="button"
              tabIndex={0}
              aria-label={`Restore draft ${item.versionName || item.fileName}`}
              onClick={() => {
                onRestoreVersion(item);
                onClose();
              }}
              onKeyDown={(e) => {
                if (e.target !== e.currentTarget) return;
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onRestoreVersion(item);
                  onClose();
                }
              }}
              className={`p-5 rounded-2xl border transition-all cursor-pointer group relative ${
                compareIds.includes(item.id)
                  ? "bg-violet-500/10 border-violet-500/50"
                  : "bg-zinc-50 dark:bg-zinc-900/60 border-zinc-200 dark:border-zinc-800 hover:border-violet-400/50"
              }`}
            >
              <div className="absolute left-[-29px] top-5 w-3 h-3 rounded-full bg-white dark:bg-[#09090b] border-2 border-violet-500/50 z-10 transition-colors group-hover:border-violet-500 group-hover:bg-violet-600" />

              <div className="flex justify-between items-start mb-2">
                <span className="text-[10px] font-bold text-zinc-500 uppercase">
                  {new Date(item.date).toLocaleDateString()}
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSetEditingVersionId(item.id);
                      onSetEditVersionName(item.versionName || `Draft ${mapIdx + 1}`);
                    }}
                    aria-label="Rename draft"
                    className="h-6 w-6 rounded bg-zinc-200/70 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white transition-colors flex items-center justify-center cursor-pointer"
                  >
                    <Edit2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => onToggleCompare(item.id, e)}
                    aria-label="Select for comparison"
                    aria-pressed={compareIds.includes(item.id)}
                    className={`h-6 w-6 rounded flex items-center justify-center transition-colors cursor-pointer ${
                      compareIds.includes(item.id)
                        ? "bg-violet-600 text-white"
                        : "bg-zinc-200/70 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white"
                    }`}
                  >
                    <Target className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => onDeleteItem(item.id, e)}
                    aria-label="Delete draft"
                    className="h-6 w-6 rounded bg-zinc-200/70 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 transition-colors flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {editingVersionId === item.id ? (
                <div className="mb-2 flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                  <input
                    type="text"
                    value={editVersionName}
                    aria-label="Draft version name"
                    onChange={(e) => onSetEditVersionName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") onRenameItem(item.id, editVersionName);
                      if (e.key === "Escape") onSetEditingVersionId(null);
                    }}
                    className="bg-white dark:bg-zinc-950 border border-violet-500/50 rounded px-2 py-1 text-xs text-zinc-950 dark:text-white outline-none w-full"
                    autoFocus
                  />
                  <button
                    type="button"
                    aria-label="Confirm draft rename"
                    onClick={() => onRenameItem(item.id, editVersionName)}
                    className="text-violet-600 dark:text-violet-400 p-1 hover:bg-zinc-200 dark:hover:bg-zinc-800 rounded cursor-pointer"
                  >
                    <Check className="h-3 w-3" aria-hidden="true" />
                  </button>
                </div>
              ) : (
                <p className="text-sm font-black text-zinc-950 dark:text-white truncate mb-2">
                  {item.versionName ? `${item.versionName} (${item.fileName})` : item.fileName}
                </p>
              )}

              <div className="flex items-center gap-4 text-[10px] font-bold">
                <span className="text-violet-700 dark:text-violet-400 font-mono tabular-nums">
                  {item.result.overallScore}% Match
                </span>
                <span className="text-zinc-400" aria-hidden="true">·</span>
                <span className="text-purple-700 dark:text-purple-400 font-mono tabular-nums">
                  {item.result.skillsMatch}% Skills
                </span>
              </div>

              <div className="flex items-center gap-3 mt-3 pt-2.5 border-t border-zinc-200 dark:border-zinc-800 text-[10px] font-semibold text-zinc-500 dark:text-zinc-400">
                <span className="flex items-center gap-1">
                  <StickyNote className="w-3 h-3 text-violet-600 dark:text-violet-400" />
                  {item.stickyNotes?.length || 0} Notes
                </span>
                <span aria-hidden="true">·</span>
                <span className="flex items-center gap-1">
                  <Highlighter className="w-3 h-3 text-purple-600 dark:text-purple-400" />
                  {item.highlights?.length || 0} Highlights
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {history.length >= 2 && (
        <div className="sticky bottom-0 left-0 right-0 pt-6 mt-6 border-t border-zinc-200 dark:border-zinc-800 bg-white/95 dark:bg-[#09090b]/95">
          <button
            type="button"
            onClick={() => {
              onOpenComparisonModal();
              onClose();
            }}
            className={`w-full py-3 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-colors duration-150 cursor-pointer ${
              compareIds.length >= 2
                ? "btn-primary uppercase tracking-wider"
                : "bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-800 text-violet-700 dark:text-violet-300"
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>
              {compareIds.length >= 2
                ? `Compare ${compareIds.length} Selected Drafts`
                : "Side-by-Side Draft Comparison"}
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
