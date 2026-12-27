import React, { useMemo, useState } from "react";
import { History, Minus, TrendingDown, TrendingUp } from "lucide-react";
import type { AnalysisResult } from "../types";

interface StoredHistoryEntry {
  id?: string;
  date?: string;
  fileName?: string;
  versionName?: string;
  result?: Partial<AnalysisResult>;
}

export interface ScoreHistoryPoint {
  id: string;
  label: string;
  subLabel: string;
  healthScore: number;
  formattingScore: number;
  bulletScore: number;
  isCurrent: boolean;
}

export const clampPct = (val: unknown, fallback = 0): number => {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(100, Math.round(n)));
};

export const computeHealthFromResult = (
  res: Partial<AnalysisResult> | undefined | null
) => {
  const formattingScore = clampPct(
    res?.atsAnalysis?.formattingScore ?? res?.formattingHealthScore,
    72
  );
  const bulletScore = clampPct(
    res?.atsAnalysis?.bulletPointQualityScore,
    68
  );
  const healthScore = clampPct(formattingScore * 0.5 + bulletScore * 0.5, 70);
  return { formattingScore, bulletScore, healthScore };
};

const formatShortDate = (iso: string): string => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Prior";
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
};

function buildHealthHistorySeries(params: {
  activeVersionId?: string | null;
  healthScore: number;
  formattingScore: number;
  bulletPointQualityScore: number;
}): ScoreHistoryPoint[] {
  const { activeVersionId, healthScore, formattingScore, bulletPointQualityScore } = params;

  let savedItems: StoredHistoryEntry[] = [];
  if (typeof window !== "undefined") {
    try {
      const raw = window.localStorage.getItem("resume_analysis_history");
      if (raw && !raw.startsWith("U2FsdGVkX1")) {
        const parsed: unknown = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          savedItems = parsed.filter(
            (item): item is StoredHistoryEntry =>
              !!item && typeof item === "object" && !Array.isArray(item) && Boolean((item as StoredHistoryEntry).result)
          );
        }
      }
    } catch {
      savedItems = [];
    }
  }

  // savedItems is stored newest-first in localStorage; exclude the currently active snapshot if present
  const priorItems = savedItems
    .filter((item, idx) => {
      if (activeVersionId && item.id === activeVersionId) return false;
      if (!activeVersionId && idx === 0) {
        const topMetrics = computeHealthFromResult(item.result);
        if (
          topMetrics.healthScore === healthScore &&
          topMetrics.formattingScore === formattingScore &&
          topMetrics.bulletScore === bulletPointQualityScore
        ) {
          return false;
        }
      }
      return true;
    })
    .slice(0, 7)
    .reverse();

  const mappedPrior: ScoreHistoryPoint[] = priorItems.map((item, idx) => {
    const metrics = computeHealthFromResult(item.result);
    const shortName = item.versionName?.trim() || `v${idx + 1}`;
    return {
      id: item.id || `hist-${idx}`,
      label: shortName.length > 12 ? `Run #${idx + 1}` : shortName,
      subLabel: `${item.fileName || "Resume"} · ${formatShortDate(item.date || "")}`,
      healthScore: metrics.healthScore,
      formattingScore: metrics.formattingScore,
      bulletScore: metrics.bulletScore,
      isCurrent: false,
    };
  });

  return [
    ...mappedPrior,
    {
      id: "current-session",
      label: "Current",
      subLabel: "Active analysis",
      healthScore,
      formattingScore,
      bulletScore: bulletPointQualityScore,
      isCurrent: true,
    },
  ];
}

export interface ResumeHealthHistoryChartProps {
  activeVersionId?: string | null;
  historyCount?: number;
  healthScore: number;
  formattingScore: number;
  bulletPointQualityScore: number;
}

export const ResumeHealthHistoryChart: React.FC<ResumeHealthHistoryChartProps> = ({
  activeVersionId,
  historyCount = 0,
  healthScore,
  formattingScore,
  bulletPointQualityScore,
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const historySeries = useMemo<ScoreHistoryPoint[]>(
    () =>
      buildHealthHistorySeries({
        activeVersionId,
        healthScore,
        formattingScore,
        bulletPointQualityScore,
      }),
    [activeVersionId, historyCount, healthScore, formattingScore, bulletPointQualityScore]
  );

  const previousPoint =
    historySeries.length >= 2 ? historySeries[historySeries.length - 2] : null;
  const deltaFromPrevious = previousPoint
    ? healthScore - previousPoint.healthScore
    : null;

  // SVG Trend Line coordinates (viewBox 640 x 96)
  const svgW = 640;
  const svgH = 96;
  const padX = 36;
  const padTop = 16;
  const padBottom = 18;
  const plotW = svgW - padX * 2;
  const plotH = svgH - padTop - padBottom;

  const minVal = Math.max(0, Math.min(...historySeries.map((p) => p.healthScore)) - 12);
  const maxVal = Math.min(
    100,
    Math.max(...historySeries.map((p) => p.healthScore), minVal + 20) + 8
  );
  const span = Math.max(15, maxVal - minVal);

  const coords = historySeries.map((pt, idx) => {
    const x =
      historySeries.length === 1
        ? svgW / 2
        : padX + (idx / (historySeries.length - 1)) * plotW;
    const y = padTop + (1 - (pt.healthScore - minVal) / span) * plotH;
    return { x, y, ...pt };
  });

  const linePoints = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(" ");
  const areaPath =
    coords.length >= 2
      ? `M ${coords[0].x.toFixed(1)},${(svgH - padBottom).toFixed(1)} ` +
        coords.map((c) => `L ${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(" ") +
        ` L ${coords[coords.length - 1].x.toFixed(1)},${(svgH - padBottom).toFixed(1)} Z`
      : "";

  const activeHover = hoveredIdx !== null ? coords[hoveredIdx] : null;

  return (
    <div className="mt-5 pt-4 border-t border-zinc-200 dark:border-zinc-800">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <History className="w-3.5 h-3.5 text-[#7e22ce] dark:text-purple-400 shrink-0" />
          <span className="text-[11px] font-black uppercase tracking-wider text-zinc-900 dark:text-zinc-100">
            Score History
          </span>
          <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
            {historySeries.length > 1
              ? `· Comparing current score against ${historySeries.length - 1} prior session${historySeries.length - 1 === 1 ? "" : "s"}`
              : "· Baseline recorded (run another scan to chart progress)"}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {activeHover && (
            <span className="text-[11px] font-mono text-zinc-600 dark:text-zinc-300 bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 px-2.5 py-0.5 rounded-md tabular-nums">
              {activeHover.label}: <strong>{activeHover.healthScore}%</strong> (Fmt {activeHover.formattingScore}% · Bullets {activeHover.bulletScore}%)
            </span>
          )}

          {deltaFromPrevious !== null && (
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg border text-[11px] font-bold font-mono tabular-nums ${
                deltaFromPrevious > 0
                  ? "bg-purple-500/12 border-purple-500/35 text-purple-800 dark:text-purple-300"
                  : deltaFromPrevious < 0
                  ? "bg-rose-500/12 border-rose-500/35 text-rose-700 dark:text-rose-400"
                  : "bg-zinc-500/10 border-zinc-300 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400"
              }`}
            >
              {deltaFromPrevious > 0 ? (
                <TrendingUp className="w-3 h-3" />
              ) : deltaFromPrevious < 0 ? (
                <TrendingDown className="w-3 h-3" />
              ) : (
                <Minus className="w-3 h-3" />
              )}
              {deltaFromPrevious > 0
                ? `+${deltaFromPrevious}% vs previous`
                : deltaFromPrevious < 0
                ? `${deltaFromPrevious}% vs previous`
                : "Unchanged vs previous"}
            </span>
          )}
        </div>
      </div>

      <div className="rounded-xl bg-zinc-50/70 dark:bg-[#09090b] border border-zinc-200/80 dark:border-zinc-800 px-3 py-2.5">
        {historySeries.length === 1 ? (
          <div className="flex items-center justify-between gap-4 py-1 px-1">
            <div className="flex items-center gap-2.5">
              <span className="w-3 h-3 rounded-full bg-[#7e22ce] ring-4 ring-purple-500/20 shrink-0" />
              <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                Current Baseline: <strong className="font-mono text-zinc-950 dark:text-white">{healthScore}%</strong>
              </span>
            </div>
            <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
              Each subsequent scan automatically appends here to visualize your improvement curve.
            </span>
          </div>
        ) : (
          <>
            <svg
              viewBox={`0 0 ${svgW} ${svgH}`}
              className="w-full h-24 overflow-visible"
              role="img"
              aria-label={`Resume Health Score history across ${historySeries.length} sessions, currently ${healthScore}%`}
            >
              <defs>
                <linearGradient id="healthHistoryGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#7e22ce" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#7e22ce" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {[0.25, 0.75].map((ratio, idx) => {
                const yLine = padTop + ratio * plotH;
                return (
                  <line
                    key={idx}
                    x1={padX}
                    y1={yLine}
                    x2={svgW - padX}
                    y2={yLine}
                    stroke="rgba(113,113,122,0.16)"
                    strokeDasharray="4 4"
                    strokeWidth="1"
                  />
                );
              })}

              {areaPath && <path d={areaPath} fill="url(#healthHistoryGrad)" />}

              <polyline
                fill="none"
                stroke="#7e22ce"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={linePoints}
              />

              {coords.map((pt, idx) => (
                <g
                  key={pt.id}
                  className="cursor-pointer"
                  tabIndex={0}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  onFocus={() => setHoveredIdx(idx)}
                  onBlur={() => setHoveredIdx(null)}
                >
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={pt.isCurrent ? 9 : 7}
                    fill="transparent"
                  />
                  {pt.isCurrent && (
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r="8"
                      fill="rgba(126,34,206,0.22)"
                    />
                  )}
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={pt.isCurrent ? 5 : 4}
                    fill={pt.isCurrent ? "#7e22ce" : "#4c1d95"}
                    stroke="#ffffff"
                    strokeWidth="1.75"
                  />
                  <text
                    x={pt.x}
                    y={pt.y - 9}
                    textAnchor="middle"
                    fill={pt.isCurrent ? "#a855f7" : "#71717a"}
                    fontSize="10"
                    fontWeight={pt.isCurrent ? "800" : "700"}
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {pt.healthScore}%
                  </text>
                </g>
              ))}
            </svg>

            <div className="flex items-center justify-between px-4 pt-1 border-t border-zinc-200/70 dark:border-zinc-800/80">
              {coords.map((pt) => (
                <div
                  key={`lbl-${pt.id}`}
                  className="text-center min-w-0"
                  title={`${pt.subLabel} — Health ${pt.healthScore}%`}
                >
                  <span
                    className={`text-[10px] font-bold block truncate ${
                      pt.isCurrent
                        ? "text-[#7e22ce] dark:text-purple-300"
                        : "text-zinc-500 dark:text-zinc-400"
                    }`}
                  >
                    {pt.label}
                  </span>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
