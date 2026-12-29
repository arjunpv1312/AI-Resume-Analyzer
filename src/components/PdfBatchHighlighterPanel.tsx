import React from "react";
import { Tag, Wand2 } from "lucide-react";
import type { AnalysisResult } from "../types";
import { getMatchedIndustrySkills } from "../utils/pdfAnnotationHelpers";

interface PdfBatchHighlighterPanelProps {
  result: AnalysisResult | null;
  batchInput: string;
  batchFeedback: string | null;
  activeBatchKeywords: { keyword: string; color: string }[];
  isBatchSuggestOpen: boolean;
  onSetBatchInput: (val: string) => void;
  onSetIsBatchSuggestOpen: (open: boolean) => void;
  onBatchHighlight: (keyword: string) => void;
  onClearBatchHighlight: (keyword: string) => void;
  onClearAllBatchHighlights: () => void;
}

export const PdfBatchHighlighterPanel: React.FC<PdfBatchHighlighterPanelProps> = ({
  result,
  batchInput,
  batchFeedback,
  activeBatchKeywords,
  isBatchSuggestOpen,
  onSetBatchInput,
  onSetIsBatchSuggestOpen,
  onBatchHighlight,
  onClearBatchHighlight,
  onClearAllBatchHighlights,
}) => {
  const safeActiveKeywords = Array.isArray(activeBatchKeywords)
    ? activeBatchKeywords
    : [];

  const submitBatchInput = () => {
    const trimmed = batchInput.trim();
    if (!trimmed) return;
    onBatchHighlight(trimmed);
    onSetBatchInput("");
    onSetIsBatchSuggestOpen(false);
  };

  return (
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
                  submitBatchInput();
                } else if (e.key === "Escape" && isBatchSuggestOpen) {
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
            onClick={submitBatchInput}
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
              const active = safeActiveKeywords.some(
                (k) => k.keyword.toLowerCase() === kw.toLowerCase()
              );
              return (
                <button
                  key={`chip-${kw}`}
                  type="button"
                  aria-pressed={active}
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
          {safeActiveKeywords.length > 0 && (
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
        <div
          role="status"
          className="text-[11px] font-semibold text-purple-700 dark:text-purple-300"
        >
          {batchFeedback}
        </div>
      )}
    </div>
  );
};
