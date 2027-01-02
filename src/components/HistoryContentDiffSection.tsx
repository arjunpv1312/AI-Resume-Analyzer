import React from "react";
import type { AnalysisHistoryItem } from "./HistoryComparisonModal";

export interface HistoryContentDiffSectionProps {
  item1: AnalysisHistoryItem;
  item2: AnalysisHistoryItem;
  resolvedMissingKeywords: string[];
  bullets1: string[];
  bullets2: string[];
}

export const HistoryContentDiffSection: React.FC<HistoryContentDiffSectionProps> = ({
  item1,
  item2,
  resolvedMissingKeywords,
  bullets1,
  bullets2,
}) => {
  const bullets1Set = new Set(bullets1.map((b) => b.trim().toLowerCase()));

  return (
    <div className="p-5 rounded-2xl bg-zinc-50/70 dark:bg-[#16161d] border border-zinc-200 dark:border-zinc-800 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-zinc-200 dark:border-zinc-800">
        <div>
          <h3 className="text-xs font-black uppercase tracking-widest text-zinc-800 dark:text-zinc-200">
            Side-by-Side Resume Content Diff
          </h3>
          <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
            Direct headline, keyword resolution, and bullet differences between{" "}
            {item1.versionName || "Draft 1"} and {item2.versionName || "Draft 2"}
          </p>
        </div>
        {resolvedMissingKeywords.length > 0 && (
          <span className="px-2.5 py-1 rounded-lg bg-violet-100 dark:bg-violet-950/60 border border-violet-300 dark:border-violet-700 text-[11px] font-bold text-violet-800 dark:text-violet-200 tabular-nums">
            {resolvedMissingKeywords.length} Missing Keyword
            {resolvedMissingKeywords.length > 1 ? "s" : ""} Resolved
          </span>
        )}
      </div>

      {resolvedMissingKeywords.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mr-1">
            Gaps Closed:
          </span>
          {resolvedMissingKeywords.slice(0, 10).map((kw: string, idx: number) => (
            <span
              key={`resolved-kw-${idx}`}
              className="px-2 py-0.5 rounded-md bg-violet-500/15 border border-violet-500/35 text-[10px] font-bold text-violet-800 dark:text-violet-200"
            >
              + {kw}
            </span>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-3.5 rounded-xl bg-white dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-black uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              {item1.versionName || "Baseline"} Title & Bullets
            </span>
            <span className="text-[10px] font-mono text-zinc-500 dark:text-zinc-400 truncate max-w-[160px]">
              {item1.resumeDataSnapshot?.title ||
                item1.result?.careerPath?.topRole ||
                item1.result?.targetRole ||
                "Role"}
            </span>
          </div>
          {bullets1.length > 0 ? (
            <ul className="space-y-1.5 text-[11px] text-zinc-600 dark:text-zinc-400">
              {bullets1.map((b, i) => (
                <li
                  key={`b1-${i}`}
                  className="leading-relaxed border-l-2 border-zinc-300 dark:border-zinc-700 pl-2"
                >
                  {b}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400 italic">
              {item1.resumeTextSnapshot
                ? item1.resumeTextSnapshot.slice(0, 320)
                : "No structured bullet snapshot captured for this version."}
            </p>
          )}
        </div>

        <div className="p-3.5 rounded-xl bg-white dark:bg-[#09090b] border border-violet-200 dark:border-violet-800/60 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-black uppercase tracking-wider text-violet-700 dark:text-violet-400">
              {item2.versionName || "Target"} Title & Updated Bullets
            </span>
            <span className="text-[10px] font-mono text-violet-700 dark:text-violet-300 truncate max-w-[160px]">
              {item2.resumeDataSnapshot?.title ||
                item2.result?.careerPath?.topRole ||
                item2.result?.targetRole ||
                "Role"}
            </span>
          </div>
          {bullets2.length > 0 ? (
            <ul className="space-y-1.5 text-[11px] text-zinc-800 dark:text-zinc-200">
              {bullets2.map((b, i) => {
                const isUpdated = !bullets1Set.has(b.trim().toLowerCase());
                return (
                  <li
                    key={`b2-${i}`}
                    className={`leading-relaxed border-l-2 pl-2 rounded-r py-0.5 ${
                      isUpdated
                        ? "border-violet-600 bg-violet-500/10 text-zinc-950 dark:text-white font-medium"
                        : "border-zinc-300 dark:border-zinc-700"
                    }`}
                  >
                    {isUpdated && (
                      <span className="text-[9px] font-black uppercase tracking-wider text-violet-700 dark:text-violet-300 mr-1.5">
                        Updated
                      </span>
                    )}
                    {b}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-[11px] text-zinc-600 dark:text-zinc-300 italic">
              {item2.resumeTextSnapshot
                ? item2.resumeTextSnapshot.slice(0, 320)
                : "No structured bullet snapshot captured for this version."}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
