import React from "react";
import { Check, Highlighter, StickyNote } from "lucide-react";
import { GlassCard } from "./ScorecardPrimitives";
import type { AnalysisHistoryItem } from "./SessionHistoryDrawer";

interface DeltaComparisonOverlayProps {
  compareIds: string[];
  history: AnalysisHistoryItem[];
  onExit: () => void;
  onRestoreVersion: (item: AnalysisHistoryItem) => void;
}

export const DeltaComparisonOverlay: React.FC<DeltaComparisonOverlayProps> = ({
  compareIds,
  history,
  onExit,
  onRestoreVersion,
}) => {
  return (
    <div
      key="delta-comparison-view"
      className="fixed inset-0 z-[70] bg-zinc-50 dark:bg-[#09090b] flex flex-col p-12 overflow-y-auto"
    >
      <div className="flex items-center justify-between mb-12">
        <h2 className="text-3xl font-black font-display text-zinc-950 dark:text-white uppercase tracking-tighter">
          Delta Intelligence Comparison
        </h2>
        <button
          onClick={onExit}
          className="px-8 py-3 rounded-full border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 font-black hover:bg-zinc-200 dark:hover:bg-zinc-800 transition-all text-xs cursor-pointer"
        >
          Exit Comparison
        </button>
      </div>

      <div
        className={`grid gap-8 ${compareIds.length === 2 ? "grid-cols-2" : compareIds.length === 3 ? "grid-cols-3" : "grid-cols-4"}`}
      >
        {compareIds
          .map((id) => history.find((h) => h.id === id))
          .map((item, idx, arr) => {
            if (!item) return null;
            const prevItem = arr[idx - 1];
            const scoreDiff = prevItem
              ? item.result.overallScore - prevItem.result.overallScore
              : 0;

            return (
              <GlassCard key={`gc-${item.id || idx}-${idx}`} className="space-y-8">
                <div className="space-y-2">
                  <p className="text-[10px] font-black text-violet-700 dark:text-violet-400 uppercase tracking-widest flex items-center justify-between">
                    <span>
                      {item.versionName || `Version ${String.fromCharCode(65 + idx)}`} -{" "}
                      {new Date(item.date).toLocaleDateString()}
                    </span>
                    {idx > 0 && scoreDiff !== 0 && (
                      <span
                        className={`px-2 py-0.5 rounded-full text-[9px] font-black ${scoreDiff > 0 ? "bg-violet-500/15 text-violet-700 dark:text-violet-300" : "bg-rose-500/15 text-rose-700 dark:text-rose-400"}`}
                      >
                        {scoreDiff > 0 ? "+" : ""}
                        {scoreDiff} pts
                      </span>
                    )}
                  </p>
                  <h3 className="text-xl font-black text-zinc-950 dark:text-white truncate">
                    {item.fileName}
                  </h3>
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <div className="relative p-4 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
                    <p className="text-[9px] font-black text-zinc-500 uppercase mb-1">
                      Intelligence Score
                    </p>
                    <p className="text-3xl font-black text-zinc-950 dark:text-white font-display tabular-nums">
                      {item.result.overallScore}%
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
                    <p className="text-[9px] font-black text-zinc-500 uppercase mb-1">
                      ATS Compatibility
                    </p>
                    <p className="text-3xl font-black text-zinc-950 dark:text-white font-display tabular-nums">
                      {item.result.atsCompatibility}%
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
                    <p className="text-[9px] font-black text-zinc-500 uppercase mb-1">
                      Skill Vector
                    </p>
                    <p className="text-3xl font-black text-zinc-950 dark:text-white font-display tabular-nums">
                      {item.result.skillsMatch}%
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
                    <p className="text-[9px] font-black text-zinc-500 uppercase mb-1">
                      Format Health
                    </p>
                    <p className="text-3xl font-black text-zinc-950 dark:text-white font-display tabular-nums">
                      {item.result.atsAnalysis.formattingScore}%
                    </p>
                  </div>
                </div>

                <div className="space-y-4">
                  <p className="text-[11px] font-black text-zinc-500 uppercase tracking-widest">
                    Core Summary
                  </p>
                  <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed italic border-l-2 border-violet-500/40 pl-4">
                    "{item.result.summary}"
                  </p>
                </div>

                <div className="space-y-4">
                  <p className="text-[11px] font-black text-zinc-500 uppercase tracking-widest">
                    Found Intelligence
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {item.result.foundSkills
                      .slice(0, 10)
                      .map((s, i) => (
                        <span
                          key={`fs-${idx}-${s}-${i}`}
                          className="px-3 py-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-[9px] font-black text-zinc-700 dark:text-zinc-300 uppercase"
                        >
                          {s}
                        </span>
                      ))}
                  </div>
                </div>

                <div className="space-y-4">
                  <p className="text-[11px] font-black text-zinc-500 uppercase tracking-widest">
                    Priority Gaps
                  </p>
                  <div className="space-y-2">
                    {item.result.skillGapReport
                      .slice(0, 3)
                      .map((gap, i) => (
                        <div
                          key={`sgr-${idx}-${gap.skill || i}-${i}`}
                          className="flex justify-between items-center text-[10px] uppercase"
                        >
                          <span className="text-zinc-700 dark:text-zinc-300">
                            {gap.skill}
                          </span>
                          <span
                            className={
                              gap.importance === "Critical"
                                ? "text-rose-600 dark:text-rose-400 font-bold"
                                : "text-purple-700 dark:text-purple-400 font-bold"
                            }
                          >
                            {gap.importance}
                          </span>
                        </div>
                      ))}
                  </div>
                </div>

                <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800 space-y-3">
                  <p className="text-[11px] font-black text-zinc-500 uppercase tracking-widest">
                    Snapshot Annotations
                  </p>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2.5 py-1 rounded bg-violet-500/10 border border-violet-500/30 text-violet-700 dark:text-violet-300 text-[10px] font-bold flex items-center gap-1">
                      <StickyNote className="w-3 h-3" /> {item.stickyNotes?.length || 0} Sticky Notes
                    </span>
                    <span className="px-2.5 py-1 rounded bg-purple-500/10 border border-purple-500/30 text-purple-700 dark:text-purple-300 text-[10px] font-bold flex items-center gap-1">
                      <Highlighter className="w-3 h-3" /> {item.highlights?.length || 0} Highlights
                    </span>
                  </div>
                  <button
                    onClick={() => onRestoreVersion(item)}
                    className="w-full mt-2 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-black uppercase tracking-wider transition-all active:scale-95 flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" /> Load & View Version
                  </button>
                </div>
              </GlassCard>
            );
          })}
      </div>
    </div>
  );
};
