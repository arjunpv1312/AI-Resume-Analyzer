import React, { useMemo } from "react";
import {
  TrendingUp,
  TrendingDown,
  Minus,
  ExternalLink,
  Wand2,
} from "lucide-react";
import { SkillYoYGrowthData } from "../types";
import { toSafeExternalHref } from "../utils/safeUrl";

export function formatSignedPct(val: number): string {
  const fixed = Number.isFinite(val) ? val.toFixed(1) : "0.0";
  return val > 0 ? `+${fixed}%` : `${fixed}%`;
}

function getTrendMeta(dir: "surging" | "growing" | "stable" | "declining") {
  if (dir === "surging") {
    return {
      label: "Surging",
      color: "text-[#4c1d95] dark:text-purple-300",
      bar: "bg-[#7e22ce]",
      Icon: TrendingUp,
    };
  }
  if (dir === "growing") {
    return {
      label: "Growing",
      color: "text-emerald-700 dark:text-emerald-400",
      bar: "bg-emerald-600 dark:bg-emerald-500",
      Icon: TrendingUp,
    };
  }
  if (dir === "declining") {
    return {
      label: "Declining",
      color: "text-rose-700 dark:text-rose-400",
      bar: "bg-rose-600 dark:bg-rose-500",
      Icon: TrendingDown,
    };
  }
  return {
    label: "Stable",
    color: "text-zinc-600 dark:text-zinc-400",
    bar: "bg-zinc-500",
    Icon: Minus,
  };
}

interface SkillYoYGrowthTableProps {
  data: SkillYoYGrowthData;
  onSkillClick?: (skillName: string) => void;
}

export const SkillYoYGrowthTable: React.FC<SkillYoYGrowthTableProps> = ({
  data,
  onSkillClick,
}) => {
  const maxAbsGrowth = useMemo(() => {
    if (!data?.items?.length) return 40;
    const maxVal = Math.max(
      ...data.items.map((item) =>
        Number.isFinite(item.yoyGrowthPct) ? Math.abs(item.yoyGrowthPct) : 0
      ),
      15
    );
    return Math.min(400, maxVal);
  }, [data]);

  return (
    <div className="space-y-5 pt-4">
      {data.summary && (
        <p className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed">
          {data.summary}
        </p>
      )}

      {/* Hairline-divided Dense Metric Table */}
      <div className="divide-y divide-zinc-200 dark:divide-zinc-800 border-t border-b border-zinc-200 dark:border-zinc-800">
        {data.items.map((item, idx) => {
          const meta = getTrendMeta(item.trendDirection);
          const TrendIcon = meta.Icon;
          const safeGrowth = Number.isFinite(item.yoyGrowthPct)
            ? Math.abs(item.yoyGrowthPct)
            : 0;
          const barPct = Math.max(
            6,
            Math.min(100, Math.round((safeGrowth / maxAbsGrowth) * 100))
          );

          return (
            <div
              key={`yoy-row-${item.skill}-${idx}`}
              className="py-3.5 grid grid-cols-1 md:grid-cols-12 gap-3 items-center hover:bg-zinc-50/70 dark:hover:bg-zinc-900/40 px-2 -mx-2 rounded-lg transition-colors duration-150"
            >
              {/* Skill & Signal */}
              <div className="md:col-span-6 min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-bold text-zinc-950 dark:text-white">
                    {item.skill}
                  </span>
                  <span
                    className="text-zinc-300 dark:text-zinc-700"
                    aria-hidden="true"
                  >
                    ·
                  </span>
                  <span
                    className={
                      item.inResume
                        ? "text-[11px] font-semibold text-emerald-700 dark:text-emerald-400"
                        : "text-[11px] font-semibold text-rose-700 dark:text-rose-400"
                    }
                  >
                    {item.inResume ? "In Resume" : "Missing in Resume"}
                  </span>
                  {item.sourceName && (
                    <>
                      <span
                        className="text-zinc-300 dark:text-zinc-700"
                        aria-hidden="true"
                      >
                        ·
                      </span>
                      <span className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate max-w-[180px]">
                        {item.sourceName}
                      </span>
                    </>
                  )}
                </div>
                <p className="text-[11px] text-zinc-600 dark:text-zinc-400 leading-snug">
                  {item.demandSignal}
                </p>
              </div>

              {/* Proportional Velocity Bar */}
              <div className="md:col-span-3 flex items-center gap-2">
                <div className="h-1.5 flex-1 bg-zinc-200 dark:bg-zinc-800 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${meta.bar}`}
                    style={{ width: `${barPct}%` }}
                  />
                </div>
              </div>

              {/* Tabular YoY % & Explicit Trend State + Optional Quick Fix */}
              <div className="md:col-span-3 flex items-center justify-between md:justify-end gap-3">
                <div
                  className={`flex items-center gap-1.5 text-xs font-bold ${meta.color}`}
                >
                  <TrendIcon className="w-3.5 h-3.5 shrink-0" />
                  <span>{meta.label}</span>
                  <span className="font-mono tabular-nums text-sm font-black ml-1">
                    {formatSignedPct(item.yoyGrowthPct)}
                  </span>
                </div>

                {!item.inResume && onSkillClick && (
                  <button
                    type="button"
                    onClick={() => onSkillClick(item.skill)}
                    title={`Add ${item.skill} in Resume Studio`}
                    className="p-1.5 rounded-lg text-[#4c1d95] dark:text-purple-300 hover:bg-purple-500/10 transition-colors cursor-pointer shrink-0"
                    aria-label={`Add ${item.skill} to resume`}
                  >
                    <Wand2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Grounded Citations & Search Queries Footer */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[11px] text-zinc-500 dark:text-zinc-400">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <span className="font-semibold text-zinc-700 dark:text-zinc-300">
            Search Grounding Sources:
          </span>
          {data.groundingSources.length > 0 ? (
            data.groundingSources.slice(0, 4).map((src, sIdx) => {
              const safeHref = toSafeExternalHref(src.url);
              return safeHref ? (
                <a
                  key={`yoy-src-${sIdx}`}
                  href={safeHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[#4c1d95] dark:text-purple-300 hover:underline font-medium"
                >
                  <span className="truncate max-w-[180px]">{src.title}</span>
                  <ExternalLink className="w-3 h-3 shrink-0" />
                </a>
              ) : (
                <span key={`yoy-src-${sIdx}`}>{src.title}</span>
              );
            })
          ) : (
            <span>Live Google Search Index (2025–2026)</span>
          )}
        </div>

        {data.searchQueries.length > 0 && (
          <span className="text-[10px] text-zinc-500 dark:text-zinc-400 truncate max-w-xs">
            Queries: {data.searchQueries.slice(0, 2).join(" · ")}
          </span>
        )}
      </div>
    </div>
  );
};
