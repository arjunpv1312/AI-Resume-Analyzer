import React from "react";
import {
  BookmarkPlus,
  ChevronDown,
  ChevronUp,
  Download,
  FileText,
  RotateCcw,
  Tag,
  Trash2,
  Wand2,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { AnalysisResult } from "../types";
import {
  getMatchedIndustrySkills,
  HIGHLIGHT_PALETTE,
  STICKY_COLOR_CONFIG,
} from "../utils/pdfAnnotationHelpers";

interface PdfAnnotatorToolbarProps {
  result: AnalysisResult | null;
  annotationMode: "sticky" | "highlight" | "batch";
  defaultStickyColor: string;
  highlightColor: string;
  visibleStickyNotes: boolean;
  isExportingPdf: boolean;
  exportError: string | null;
  stickyNotesCount: number;
  pendingNoteClear: "page" | "all" | null;
  pdfScale: number;
  pageNumber: number;
  numPages?: number;
  batchInput: string;
  batchFeedback: string | null;
  activeBatchKeywords: { keyword: string; color: string }[];
  isBatchSuggestOpen: boolean;
  onSetAnnotationMode: (mode: "sticky" | "highlight" | "batch") => void;
  onSetDefaultStickyColor: (color: string) => void;
  onSetHighlightColor: (color: string) => void;
  onToggleVisibleStickyNotes: () => void;
  onTakeSnapshot: () => void;
  onExportAnnotatedPdf: () => void;
  onSetPendingNoteClear: (value: "page" | "all" | null) => void;
  onConfirmClearNotes: () => void;
  onChangePdfScale: (next: number) => void;
  onChangePageNumber: (next: number) => void;
  onDismissExportError: () => void;
  onSetBatchInput: (val: string) => void;
  onSetIsBatchSuggestOpen: (open: boolean) => void;
  onBatchHighlight: (keyword: string) => void;
  onClearBatchHighlight: (keyword: string) => void;
  onClearAllBatchHighlights: () => void;
}

export const PdfAnnotatorToolbar: React.FC<PdfAnnotatorToolbarProps> = ({
  result,
  annotationMode,
  defaultStickyColor,
  highlightColor,
  visibleStickyNotes,
  isExportingPdf,
  exportError,
  stickyNotesCount,
  pendingNoteClear,
  pdfScale,
  pageNumber,
  numPages,
  batchInput,
  batchFeedback,
  activeBatchKeywords,
  isBatchSuggestOpen,
  onSetAnnotationMode,
  onSetDefaultStickyColor,
  onSetHighlightColor,
  onToggleVisibleStickyNotes,
  onTakeSnapshot,
  onExportAnnotatedPdf,
  onSetPendingNoteClear,
  onConfirmClearNotes,
  onChangePdfScale,
  onChangePageNumber,
  onDismissExportError,
  onSetBatchInput,
  onSetIsBatchSuggestOpen,
  onBatchHighlight,
  onClearBatchHighlight,
  onClearAllBatchHighlights,
}) => (
  <div className="flex flex-col w-full mb-5 gap-3">
    <div className="flex flex-wrap items-center justify-between gap-3 w-full">
      <div className="flex flex-wrap items-center gap-2">
        <FileText className="h-4 w-4 text-violet-600 dark:text-violet-400" />
        <h3 className="text-sm font-black text-zinc-950 dark:text-white uppercase tracking-widest mr-2">
          Document Preview &amp; Annotator
        </h3>

        <div className="flex items-center bg-zinc-100 dark:bg-zinc-900 p-1 rounded-lg border border-zinc-200 dark:border-zinc-800 gap-1">
          {(["sticky", "highlight", "batch"] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => onSetAnnotationMode(mode)}
              className={`px-3 py-1 text-[10px] font-bold uppercase tracking-wider rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                annotationMode === mode
                  ? "bg-violet-600/20 text-violet-800 dark:text-violet-300 border border-violet-500/40"
                  : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white"
              }`}
            >
              {mode === "sticky"
                ? "Sticky Notes"
                : mode === "highlight"
                ? "Highlight"
                : "Batch Match"}
            </button>
          ))}
        </div>

        {annotationMode === "sticky" && (
          <div className="flex items-center gap-1.5 pl-2 border-l border-zinc-200 dark:border-zinc-700">
            {Object.entries(STICKY_COLOR_CONFIG).map(([ckey, cval]) => (
              <button
                key={`sticky-color-${ckey}`}
                type="button"
                aria-label={`Select sticky note color ${cval.label}`}
                onClick={() => onSetDefaultStickyColor(ckey)}
                className={`w-4 h-4 rounded-full border border-zinc-400/50 cursor-pointer ${
                  defaultStickyColor === ckey
                    ? "scale-125 ring-2 ring-violet-500"
                    : "opacity-65 hover:opacity-100"
                }`}
                style={{ backgroundColor: cval.dotColor }}
                title={`New Note: ${cval.label}`}
              />
            ))}
          </div>
        )}

        {annotationMode === "highlight" && (
          <div className="flex items-center gap-1 pl-2 border-l border-zinc-200 dark:border-zinc-700">
            {HIGHLIGHT_PALETTE.map((color, idx) => (
              <button
                key={`pal-${color}`}
                type="button"
                aria-label={`Select highlight color ${idx + 1}`}
                onClick={() => onSetHighlightColor(color)}
                className={`w-4 h-4 rounded-full border border-zinc-400/40 cursor-pointer ${
                  highlightColor === color
                    ? "scale-125 ring-1 ring-violet-500"
                    : "hover:scale-110"
                }`}
                style={{ backgroundColor: color }}
              />
            ))}
          </div>
        )}
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        <button
          type="button"
          onClick={onToggleVisibleStickyNotes}
          className={`px-2.5 py-1.5 text-[10px] font-bold rounded-md border transition-colors cursor-pointer ${
            visibleStickyNotes
              ? "bg-violet-500/15 border-violet-500/35 text-violet-800 dark:text-violet-300"
              : "border-zinc-200 dark:border-zinc-800 text-zinc-500"
          }`}
        >
          {visibleStickyNotes ? "Notes Visible" : "Notes Hidden"}
        </button>

        {result && (
          <button
            type="button"
            onClick={onTakeSnapshot}
            className="px-3 py-1.5 flex items-center gap-1.5 text-[10px] font-bold uppercase rounded-md text-violet-800 dark:text-violet-300 bg-violet-500/15 border border-violet-500/35 hover:bg-violet-500/25 cursor-pointer whitespace-nowrap"
          >
            <BookmarkPlus className="h-3.5 w-3.5" />
            <span>Snapshot</span>
          </button>
        )}

        <button
          type="button"
          onClick={onExportAnnotatedPdf}
          disabled={isExportingPdf}
          className="px-3 py-1.5 flex items-center gap-1.5 text-[10px] font-bold uppercase rounded-md text-purple-800 dark:text-purple-300 bg-purple-500/15 border border-purple-500/35 hover:bg-purple-500/25 disabled:opacity-40 cursor-pointer whitespace-nowrap"
        >
          <Download className="h-3.5 w-3.5" />
          <span>{isExportingPdf ? "Exporting..." : "Export PDF"}</span>
        </button>

        {stickyNotesCount > 0 &&
          (pendingNoteClear ? (
            <div className="flex items-center gap-1 bg-rose-500/15 border border-rose-500/40 rounded-md px-2 py-1 text-[10px]">
              <span className="font-bold text-rose-700 dark:text-rose-200">
                {pendingNoteClear === "page"
                  ? `Clear Page ${pageNumber}?`
                  : `Clear All (${stickyNotesCount})?`}
              </span>
              <button
                type="button"
                onClick={onConfirmClearNotes}
                className="px-2 py-0.5 rounded bg-rose-600 text-white font-bold cursor-pointer"
              >
                Yes
              </button>
              <button
                type="button"
                onClick={() => onSetPendingNoteClear(null)}
                className="px-1.5 py-0.5 rounded bg-zinc-700 text-white font-bold cursor-pointer"
              >
                No
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onSetPendingNoteClear("all")}
              className="px-2.5 py-1.5 flex items-center gap-1 text-[10px] font-bold uppercase rounded-md text-rose-700 dark:text-rose-300 bg-rose-500/10 border border-rose-500/25 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" /> Clear ({stickyNotesCount})
            </button>
          ))}

        <div className="flex items-center gap-1 bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-1 rounded-lg">
          <button
            type="button"
            aria-label="Zoom out PDF preview"
            onClick={() =>
              onChangePdfScale(
                Math.max(0.4, Math.round((pdfScale - 0.1) * 10) / 10)
              )
            }
            disabled={pdfScale <= 0.4}
            className="p-1 text-zinc-600 dark:text-zinc-300 disabled:opacity-30 cursor-pointer"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="text-[10px] font-mono font-bold tabular-nums px-1 min-w-[38px] text-center">
            {Math.round(pdfScale * 100)}%
          </span>
          <button
            type="button"
            aria-label="Zoom in PDF preview"
            onClick={() =>
              onChangePdfScale(
                Math.min(2.0, Math.round((pdfScale + 0.1) * 10) / 10)
              )
            }
            disabled={pdfScale >= 2.0}
            className="p-1 text-zinc-600 dark:text-zinc-300 disabled:opacity-30 cursor-pointer"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            aria-label="Reset PDF preview zoom"
            onClick={() => onChangePdfScale(0.8)}
            className="p-1 text-zinc-500 hover:text-violet-600 cursor-pointer"
            title="Reset Zoom"
          >
            <RotateCcw className="w-3 h-3" />
          </button>
        </div>

        {numPages && numPages > 1 && (
          <div className="flex items-center gap-1 bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-1 rounded-lg">
            <button
              type="button"
              aria-label="Previous PDF page"
              onClick={() => onChangePageNumber(Math.max(1, pageNumber - 1))}
              disabled={pageNumber <= 1}
              className="w-6 h-6 flex items-center justify-center rounded disabled:opacity-40 cursor-pointer"
            >
              <ChevronUp className="h-3.5 w-3.5" />
            </button>
            <span className="text-[10px] font-mono font-bold tabular-nums px-1">
              {pageNumber}/{numPages}
            </span>
            <button
              type="button"
              aria-label="Next PDF page"
              onClick={() =>
                onChangePageNumber(Math.min(numPages, pageNumber + 1))
              }
              disabled={pageNumber >= numPages}
              className="w-6 h-6 flex items-center justify-center rounded disabled:opacity-40 cursor-pointer"
            >
              <ChevronDown className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>

    {exportError && (
      <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-700 dark:text-rose-300 flex items-center justify-between">
        <span>{exportError}</span>
        <button
          type="button"
          aria-label="Dismiss PDF export error"
          onClick={onDismissExportError}
          className="cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    )}

    {(annotationMode === "batch" || activeBatchKeywords.length > 0) && (
      <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-900/70 border border-purple-500/30 text-left no-pdf-scan space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-black text-zinc-950 dark:text-white uppercase tracking-wider">
            <Wand2 className="w-4 h-4 text-purple-600 dark:text-purple-400" />
            <span>Batch Keyword Highlighter</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative flex-1 sm:w-64">
              <input
                type="text"
                aria-label="Highlight keyword across PDF page"
                placeholder="Highlight skill across page..."
                value={batchInput}
                onFocus={() => onSetIsBatchSuggestOpen(true)}
                onChange={(e) => {
                  onSetBatchInput(e.target.value);
                  onSetIsBatchSuggestOpen(true);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && batchInput.trim()) {
                    onBatchHighlight(batchInput.trim());
                    onSetBatchInput("");
                    onSetIsBatchSuggestOpen(false);
                  }
                }}
                className="w-full bg-white dark:bg-zinc-950 border border-purple-500/30 rounded-lg px-3 py-1.5 text-xs text-zinc-950 dark:text-white placeholder-zinc-400 focus:outline-none focus:border-purple-500"
              />
              {isBatchSuggestOpen && (
                <div className="absolute z-50 left-0 right-0 top-full mt-2 p-3 bg-white dark:bg-zinc-900 border border-purple-500/40 rounded-xl shadow-2xl max-h-60 overflow-y-auto space-y-2">
                  <div className="flex justify-between items-center text-[10px] font-bold text-purple-700 dark:text-purple-300 border-b border-zinc-200 dark:border-zinc-800 pb-1">
                    <span>Quick Suggestions</span>
                    <button
                      type="button"
                      onClick={() => onSetIsBatchSuggestOpen(false)}
                      className="cursor-pointer"
                    >
                      Close
                    </button>
                  </div>
                  {Object.entries(
                    getMatchedIndustrySkills(result?.targetRole, batchInput)
                      .skillsByCategory
                  ).map(([catName, skills]) => (
                    <div key={catName}>
                      <div className="text-[10px] font-bold text-zinc-500 uppercase mb-1">
                        {catName}
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {skills.map((sk) => (
                          <button
                            key={sk}
                            type="button"
                            onClick={() => {
                              onBatchHighlight(sk);
                              onSetBatchInput("");
                              onSetIsBatchSuggestOpen(false);
                            }}
                            className="px-2 py-0.5 rounded bg-purple-500/10 border border-purple-500/30 text-purple-700 dark:text-purple-300 text-[10px] font-bold cursor-pointer"
                          >
                            {sk}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                if (batchInput.trim()) {
                  onBatchHighlight(batchInput.trim());
                  onSetBatchInput("");
                  onSetIsBatchSuggestOpen(false);
                }
              }}
              disabled={!batchInput.trim()}
              className="px-3 py-1.5 bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold rounded-lg disabled:opacity-40 cursor-pointer whitespace-nowrap"
            >
              Highlight
            </button>
          </div>
        </div>

        {result && (
          <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-zinc-200 dark:border-zinc-800">
            <span className="text-[10px] font-bold text-zinc-500 flex items-center gap-1 mr-1">
              <Tag className="w-3 h-3" /> Quick Terms:
            </span>
            {Array.from(
              new Set([
                ...(result.atsAnalysis?.jobKeywordsFound || []),
                ...(result.skillGapReport || []).map((g) => g.skill),
              ])
            )
              .slice(0, 8)
              .map((kw) => {
                const active = activeBatchKeywords.some(
                  (k) => k.keyword.toLowerCase() === kw.toLowerCase()
                );
                return (
                  <button
                    key={`chip-${kw}`}
                    type="button"
                    onClick={() =>
                      active
                        ? onClearBatchHighlight(kw)
                        : onBatchHighlight(kw)
                    }
                    className={`px-2 py-0.5 rounded text-[10px] font-bold border cursor-pointer ${
                      active
                        ? "bg-violet-600 text-white border-violet-600"
                        : "bg-white dark:bg-zinc-950 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800"
                    }`}
                  >
                    {kw}
                  </button>
                );
              })}
            {activeBatchKeywords.length > 0 && (
              <button
                type="button"
                onClick={onClearAllBatchHighlights}
                className="ml-auto text-[10px] font-bold text-rose-600 dark:text-rose-400 cursor-pointer"
              >
                Clear All
              </button>
            )}
          </div>
        )}

        {batchFeedback && (
          <div className="text-[11px] font-semibold text-purple-700 dark:text-purple-300">
            {batchFeedback}
          </div>
        )}
      </div>
    )}
  </div>
);
