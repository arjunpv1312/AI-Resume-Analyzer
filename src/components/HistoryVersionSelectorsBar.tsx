import React from "react";
import type { AnalysisHistoryItem } from "./HistoryComparisonModal";
import { clampComparisonScore } from "./HistoryComparisonSections";

interface HistoryVersionSelectorsBarProps {
  history: AnalysisHistoryItem[];
  v1Id: string;
  v2Id: string;
  item1?: AnalysisHistoryItem;
  item2?: AnalysisHistoryItem;
  onChangeV1: (id: string) => void;
  onChangeV2: (id: string) => void;
  onLoadVersion?: (item: AnalysisHistoryItem) => void;
  onClose: () => void;
}

export const HistoryVersionSelectorsBar: React.FC<
  HistoryVersionSelectorsBarProps
> = ({
  history,
  v1Id,
  v2Id,
  item1,
  item2,
  onChangeV1,
  onChangeV2,
  onLoadVersion,
  onClose,
}) => (
  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-2xl bg-zinc-50 dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800">
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-extrabold uppercase tracking-widest text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-zinc-400" />
          Baseline Version (Earlier)
        </span>
        {item1 && onLoadVersion && (
          <button
            type="button"
            onClick={() => {
              onLoadVersion(item1);
              onClose();
            }}
            className="text-[10px] text-violet-700 dark:text-violet-400 hover:underline font-bold transition-colors cursor-pointer"
          >
            Load into Dashboard →
          </button>
        )}
      </div>
      <select
        aria-label="Select baseline resume version"
        value={v1Id}
        onChange={(e) => onChangeV1(e.target.value)}
        className="w-full bg-white dark:bg-[#111116] border border-zinc-300 dark:border-zinc-700 rounded-xl p-2.5 text-xs text-zinc-950 dark:text-white outline-none focus:border-violet-600"
      >
        {history.map((h, idx) => (
          <option key={`v1-opt-${h.id || idx}-${idx}`} value={h.id}>
            {h.versionName || `Version ${idx + 1}`} ({h.fileName}) -{" "}
            {new Date(h.date).toLocaleDateString()} [Score:{" "}
            {clampComparisonScore(h.result?.overallScore)}%]
          </option>
        ))}
      </select>
    </div>

    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-extrabold uppercase tracking-widest text-violet-700 dark:text-violet-400 flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-violet-600 dark:bg-violet-400" />
          Optimized Version (Comparison Target)
        </span>
        {item2 && onLoadVersion && (
          <button
            type="button"
            onClick={() => {
              onLoadVersion(item2);
              onClose();
            }}
            className="text-[10px] text-violet-700 dark:text-violet-400 hover:underline font-bold transition-colors cursor-pointer"
          >
            Load into Dashboard →
          </button>
        )}
      </div>
      <select
        aria-label="Select target resume version"
        value={v2Id}
        onChange={(e) => onChangeV2(e.target.value)}
        className="w-full bg-white dark:bg-[#111116] border border-violet-300 dark:border-violet-700/70 rounded-xl p-2.5 text-xs text-zinc-950 dark:text-white outline-none focus:border-violet-600"
      >
        {history.map((h, idx) => (
          <option key={`v2-opt-${h.id || idx}-${idx}`} value={h.id}>
            {h.versionName || `Version ${idx + 1}`} ({h.fileName}) -{" "}
            {new Date(h.date).toLocaleDateString()} [Score:{" "}
            {clampComparisonScore(h.result?.overallScore)}%]
          </option>
        ))}
      </select>
    </div>
  </div>
);
