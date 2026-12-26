import React from "react";
import { Calendar, Plus, TrendingUp } from "lucide-react";
import type { AnalysisHistoryItem } from "./HistoryComparisonModal";

export interface ComparisonMetric {
  label: string;
  v1: number;
  v2: number;
  pts: number;
  pct: number;
  isPositive: boolean;
  isNeutral: boolean;
  color: string;
}

export function clampComparisonScore(val: unknown, fallback = 0): number {
  const n = typeof val === "number" ? val : Number(val);
  return Number.isFinite(n) ? Math.min(100, Math.max(0, n)) : fallback;
}

export function calculateScoreImprovement(val1: number, val2: number) {
  const safe1 = clampComparisonScore(val1, 0);
  const safe2 = clampComparisonScore(val2, 0);
  const pts = Math.round((safe2 - safe1) * 10) / 10;
  const base = safe1 === 0 ? 1 : safe1;
  const pct = ((safe2 - safe1) / base) * 100;
  return {
    pts,
    pct: Math.round(pct * 10) / 10,
    isPositive: pts > 0,
    isNeutral: pts === 0,
  };
}

export function extractDraftBullets(item?: AnalysisHistoryItem): string[] {
  if (!item) return [];
  const snapBullets: string[] = Array.isArray(item.resumeDataSnapshot?.experience)
    ? item.resumeDataSnapshot.experience.flatMap((exp: any) =>
        Array.isArray(exp?.bulletPoints) ? exp.bulletPoints : []
      )
    : [];
  if (snapBullets.length > 0) return snapBullets.slice(0, 6);
  const raw = item.resumeTextSnapshot || item.result?.atsMetadata?.rawText || "";
  if (typeof raw !== "string" || !raw) return [];
  return raw
    .split(/\r?\n/)
    .map((l: string) => l.trim())
    .filter((l: string) => l.startsWith("•") || l.startsWith("-") || l.length > 45)
    .map((l: string) => l.replace(/^[•\-*]\s*/, ""))
    .slice(0, 6);
}

interface HistoryScoreMetricsGridProps {
  metrics: ComparisonMetric[];
}

export const HistoryScoreMetricsGrid: React.FC<HistoryScoreMetricsGridProps> = ({
  metrics,
}) => (
  <div className="space-y-3">
    <div className="flex items-center justify-between">
      <h3 className="text-xs font-black uppercase tracking-widest text-zinc-700 dark:text-zinc-300 flex items-center gap-2">
        <TrendingUp className="w-4 h-4 text-violet-600 dark:text-violet-400" />
        Score Improvement Metrics
      </h3>
      <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
        Relative percentage gain between selected versions
      </span>
    </div>

    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
      {metrics.map((metric, mIdx) => {
        const safeV1 = clampComparisonScore(metric.v1, 0);
        const safeV2 = clampComparisonScore(metric.v2, 0);
        return (
          <div
            key={`metric-${metric.label}-${mIdx}`}
            className="p-4 rounded-2xl bg-zinc-50/70 dark:bg-[#16161d] border border-zinc-200 dark:border-zinc-800 hover:border-violet-300 dark:hover:border-violet-700/60 transition-all"
          >
            <div className="flex items-start justify-between mb-3">
              <span className="text-[11px] font-bold text-zinc-600 dark:text-zinc-400">
                {metric.label}
              </span>
              <span
                className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold tabular-nums ${
                  metric.isPositive
                    ? "bg-violet-50 dark:bg-violet-950/50 text-violet-700 dark:text-violet-300 border border-violet-200 dark:border-violet-800/60"
                    : metric.isNeutral
                    ? "bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400"
                    : "bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800/60"
                }`}
              >
                {metric.isPositive ? "+" : ""}
                {metric.pct}%
              </span>
            </div>

            <div className="flex items-baseline justify-between mb-2">
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-black font-display text-zinc-950 dark:text-white tabular-nums">
                  {safeV2}%
                </span>
                <span className="text-xs text-zinc-400 dark:text-zinc-500 line-through tabular-nums">
                  {safeV1}%
                </span>
              </div>
              <span
                className={`text-xs font-extrabold tabular-nums ${
                  metric.isPositive
                    ? "text-violet-700 dark:text-violet-400"
                    : metric.isNeutral
                    ? "text-zinc-500"
                    : "text-rose-700 dark:text-rose-400"
                }`}
              >
                {metric.isPositive ? `+${metric.pts} pts` : `${metric.pts} pts`}
              </span>
            </div>

            <div
              role="progressbar"
              aria-valuenow={Math.round(safeV2)}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`${metric.label} target version score`}
              className="w-full bg-zinc-200 dark:bg-zinc-800 h-2 rounded-full overflow-hidden relative"
            >
              <div
                className="h-full bg-zinc-400 dark:bg-zinc-600 rounded-full"
                style={{ width: `${safeV1}%` }}
              />
              <div
                className={`absolute top-0 bottom-0 left-0 rounded-full bg-gradient-to-r ${metric.color} transition-all duration-700`}
                style={{ width: `${safeV2}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  </div>
);

interface HistoryComparisonColumnsProps {
  item1: AnalysisHistoryItem;
  item2: AnalysisHistoryItem;
  newlyAddedSkills: string[];
}

export const HistoryComparisonColumns: React.FC<HistoryComparisonColumnsProps> = ({
  item1,
  item2,
  newlyAddedSkills,
}) => (
  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
    {/* Column 1: Baseline */}
    <div className="p-5 rounded-2xl bg-zinc-50 dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800 space-y-4">
      <div className="pb-3 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
        <div>
          <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500 dark:text-zinc-400 block">
            Baseline Document
          </span>
          <h4 className="text-sm font-black text-zinc-950 dark:text-white truncate max-w-[260px]">
            {item1.versionName || item1.fileName}
          </h4>
        </div>
        <span className="text-[10px] text-zinc-500 dark:text-zinc-400 flex items-center gap-1 tabular-nums">
          <Calendar className="w-3 h-3" /> {new Date(item1.date).toLocaleDateString()}
        </span>
      </div>

      <div>
        <span className="text-[10px] font-black uppercase tracking-wider text-zinc-500 dark:text-zinc-400 block mb-1">
          Resume Summary
        </span>
        <p className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed italic bg-white dark:bg-[#111116] p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 line-clamp-4">
          "{item1.result.summary}"
        </p>
      </div>

      <div>
        <span className="text-[10px] font-black uppercase tracking-wider text-zinc-500 dark:text-zinc-400 block mb-2">
          Matched Skills ({item1.result.foundSkills?.length || 0})
        </span>
        <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto">
          {item1.result.foundSkills?.map((skill: string, sIdx: number) => (
            <span
              key={`s1-${skill}-${sIdx}`}
              className="px-2 py-0.5 rounded-md bg-white dark:bg-[#111116] border border-zinc-200 dark:border-zinc-800 text-[10px] text-zinc-700 dark:text-zinc-300 font-medium"
            >
              {skill}
            </span>
          ))}
        </div>
      </div>
    </div>

    {/* Column 2: Optimized */}
    <div className="p-5 rounded-2xl bg-violet-50/40 dark:bg-violet-950/20 border border-violet-200 dark:border-violet-800/50 space-y-4">
      <div className="pb-3 border-b border-violet-200 dark:border-violet-800/50 flex items-center justify-between">
        <div>
          <span className="text-[10px] font-black uppercase tracking-widest text-violet-700 dark:text-violet-400 block">
            Optimized Target
          </span>
          <h4 className="text-sm font-black text-zinc-950 dark:text-white truncate max-w-[260px]">
            {item2.versionName || item2.fileName}
          </h4>
        </div>
        <span className="text-[10px] text-violet-700 dark:text-violet-300 flex items-center gap-1 tabular-nums">
          <Calendar className="w-3 h-3" /> {new Date(item2.date).toLocaleDateString()}
        </span>
      </div>

      <div>
        <span className="text-[10px] font-black uppercase tracking-wider text-violet-700 dark:text-violet-300 block mb-1">
          Enhanced Resume Summary
        </span>
        <p className="text-xs text-zinc-800 dark:text-zinc-200 leading-relaxed italic bg-white/80 dark:bg-[#111116] p-3 rounded-xl border border-violet-200 dark:border-violet-800/50 line-clamp-4">
          "{item2.result.summary}"
        </p>
      </div>

      <div>
        <div className="flex items-center justify-between mb-2">
          <span className="text-[10px] font-black uppercase tracking-wider text-violet-700 dark:text-violet-300 block">
            Matched Skills ({item2.result.foundSkills?.length || 0})
          </span>
          {newlyAddedSkills.length > 0 && (
            <span className="text-[10px] font-bold text-purple-700 dark:text-purple-300 flex items-center gap-1">
              <Plus className="w-3 h-3" /> {newlyAddedSkills.length} Newly Detected
            </span>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto">
          {item2.result.foundSkills?.map((skill: string, sIdx: number) => {
            const isNew = newlyAddedSkills.includes(skill);
            return (
              <span
                key={`s2-${skill}-${sIdx}`}
                className={`px-2 py-0.5 rounded-md text-[10px] font-medium border flex items-center gap-1 ${
                  isNew
                    ? "bg-violet-100 dark:bg-violet-950/60 border-violet-300 dark:border-violet-700 text-violet-800 dark:text-violet-200 font-bold"
                    : "bg-white dark:bg-[#111116] border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300"
                }`}
              >
                {isNew && <Plus className="w-2.5 h-2.5 text-violet-600 dark:text-violet-400" />}
                {skill}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  </div>
);

interface HistoryContentDiffSectionProps {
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
