import React, { useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FileCheck2,
  History,
  Minus,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Wand2,
} from "lucide-react";
import type { AnalysisResult } from "../types";

interface StoredHistoryEntry {
  id?: string;
  date?: string;
  fileName?: string;
  versionName?: string;
  result?: Partial<AnalysisResult>;
}

interface ResumeHealthGaugeProps {
  result: AnalysisResult;
  activeVersionId?: string | null;
  historyCount?: number;
  onOpenBuilder?: () => void;
  onInspectReasons?: () => void;
}

interface ScoreHistoryPoint {
  id: string;
  label: string;
  subLabel: string;
  healthScore: number;
  formattingScore: number;
  bulletScore: number;
  isCurrent: boolean;
}

const clampPct = (val: unknown, fallback = 0): number => {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(100, Math.round(n)));
};

const computeHealthFromResult = (res: Partial<AnalysisResult> | undefined | null) => {
  const formattingScore = clampPct(
    res?.atsAnalysis?.formattingScore ?? res?.formattingHealthScore,
    72
  );
  const bulletScore = clampPct(
    res?.atsAnalysis?.bulletPointQualityScore,
    68
  );
  const healthScore = Math.round(formattingScore * 0.5 + bulletScore * 0.5);
  return { formattingScore, bulletScore, healthScore };
};

const formatShortDate = (iso: string): string => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Prior";
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
};

export const ResumeHealthGauge: React.FC<ResumeHealthGaugeProps> = ({
  result,
  activeVersionId,
  historyCount = 0,
  onOpenBuilder,
  onInspectReasons,
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const {
    formattingScore,
    bulletScore: bulletPointQualityScore,
    healthScore,
  } = computeHealthFromResult(result);

  const historySeries = useMemo<ScoreHistoryPoint[]>(() => {
    let savedItems: StoredHistoryEntry[] = [];
    if (typeof window !== "undefined") {
      try {
        const raw = window.localStorage.getItem("resume_analysis_history");
        if (raw && !raw.startsWith("U2FsdGVkX1")) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            savedItems = parsed.filter(
              (item) => item && typeof item === "object" && item.result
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
        // If no activeVersionId is provided, still avoid duplicating an identical top item from the same run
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
      const shortName =
        item.versionName?.trim() ||
        `v${idx + 1}`;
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
  }, [activeVersionId, historyCount, healthScore, formattingScore, bulletPointQualityScore]);

  const previousPoint =
    historySeries.length >= 2
      ? historySeries[historySeries.length - 2]
      : null;
  const deltaFromPrevious = previousPoint
    ? healthScore - previousPoint.healthScore
    : null;

  const readiness =
    healthScore >= 85
      ? {
          label: "Interview Ready",
          summary:
            "Strong ATS structure and quantified achievement bullets make this resume ready for top-tier recruiter screening.",
          strokeColor: "#7e22ce",
          badgeClass:
            "bg-purple-500/12 border-purple-500/35 text-purple-800 dark:text-purple-300",
          icon: CheckCircle2,
        }
      : healthScore >= 70
      ? {
          label: "Strong Readiness",
          summary:
            "Solid formatting foundation with room to lift bullet impact using sharper action verbs and measurable outcomes.",
          strokeColor: "#4c1d95",
          badgeClass:
            "bg-violet-500/12 border-violet-500/35 text-violet-800 dark:text-purple-300",
          icon: Sparkles,
        }
      : healthScore >= 55
      ? {
          label: "Needs Polish",
          summary:
            "Formatting or bullet quantification is holding back parser confidence. A few targeted edits will raise your score quickly.",
          strokeColor: "#71717a",
          badgeClass:
            "bg-zinc-500/12 border-zinc-400/40 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300",
          icon: Activity,
        }
      : {
          label: "Action Required",
          summary:
            "Significant formatting or weak-bullet gaps detected. Use the ATS Builder & Coach to restructure headings and quantify impact.",
          strokeColor: "#e11d48",
          badgeClass:
            "bg-rose-500/12 border-rose-500/35 text-rose-700 dark:text-rose-400",
          icon: AlertTriangle,
        };

  const StatusIcon = readiness.icon;

  // Full-circle SVG progress ring math (radius = 46, circumference = 2 * pi * 46)
  const radius = 46;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - healthScore / 100);

  // SVG Trend Line coordinates (viewBox 640 x 96)
  const svgW = 640;
  const svgH = 96;
  const padX = 36;
  const padTop = 16;
  const padBottom = 18;
  const plotW = svgW - padX * 2;
  const plotH = svgH - padTop - padBottom;

  const minVal = Math.max(
    0,
    Math.min(...historySeries.map((p) => p.healthScore)) - 12
  );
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
    const y =
      padTop + (1 - (pt.healthScore - minVal) / span) * plotH;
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
    <section
      aria-label="Resume Health Score Indicator"
      className="rounded-2xl bg-white dark:bg-[#111116] border border-zinc-200 dark:border-zinc-800 p-5 sm:p-6 shadow-sm"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* Left: Circular Progress Gauge + Readiness Headline */}
        <div className="lg:col-span-7 flex flex-col sm:flex-row items-center sm:items-start gap-5">
          <div className="relative w-28 h-28 shrink-0 flex items-center justify-center">
            <svg
              viewBox="0 0 112 112"
              className="w-28 h-28 -rotate-90"
              role="img"
              aria-label={`Resume Health Score: ${healthScore} percent — ${readiness.label}`}
            >
              <circle
                cx="56"
                cy="56"
                r={radius}
                fill="none"
                stroke="rgba(113,113,122,0.18)"
                strokeWidth="9"
              />
              <circle
                cx="56"
                cy="56"
                r={radius}
                fill="none"
                stroke={readiness.strokeColor}
                strokeWidth="9"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="transition-[stroke-dashoffset] duration-300 ease-out"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-2xl font-black font-mono tabular-nums leading-none text-zinc-950 dark:text-white">
                {healthScore}%
              </span>
              <span className="text-[9px] font-extrabold uppercase tracking-widest text-zinc-500 dark:text-zinc-400 mt-1">
                Health
              </span>
            </div>
          </div>

          <div className="space-y-2 text-center sm:text-left">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
              <h3 className="text-base font-black font-display text-zinc-950 dark:text-white tracking-tight">
                Resume Health Score
              </h3>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg border text-[11px] font-bold uppercase tracking-wider ${readiness.badgeClass}`}
              >
                <StatusIcon className="w-3.5 h-3.5 shrink-0" />
                {readiness.label}
              </span>
            </div>

            <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed max-w-xl">
              {readiness.summary}
            </p>

            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 pt-1 no-print">
              {onOpenBuilder && (
                <button
                  type="button"
                  onClick={onOpenBuilder}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#4c1d95] dark:text-purple-300 hover:text-[#7e22ce] dark:hover:text-purple-200 transition-colors cursor-pointer"
                >
                  <Wand2 className="w-3.5 h-3.5" />
                  <span>Improve with ATS Coach</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              )}
              {onInspectReasons && (
                <button
                  type="button"
                  onClick={onInspectReasons}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 transition-colors cursor-pointer"
                >
                  <FileCheck2 className="w-3.5 h-3.5" />
                  <span>Inspect Score Breakdown</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Right: Dual Component Sub-Meters (formattingScore & bulletPointQualityScore) */}
        <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3 border-t lg:border-t-0 lg:border-l border-zinc-200 dark:border-zinc-800 pt-4 lg:pt-0 lg:pl-6">
          {[
            {
              label: "Formatting Score",
              value: formattingScore,
              hint:
                formattingScore >= 75
                  ? "Clean ATS section hierarchy & layout"
                  : "Standardize headers & section spacing",
              barColor: formattingScore < 70 ? "#e11d48" : "#4c1d95",
            },
            {
              label: "Bullet Point Quality",
              value: bulletPointQualityScore,
              hint:
                bulletPointQualityScore >= 75
                  ? "Strong action verbs & quantified metrics"
                  : "Add measurable %, $, or scale outcomes",
              barColor: bulletPointQualityScore < 70 ? "#e11d48" : "#7e22ce",
            },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-xl bg-zinc-50/80 dark:bg-[#09090b] border border-zinc-200/80 dark:border-zinc-800 px-4 py-3"
            >
              <div className="flex items-baseline justify-between gap-2 mb-1.5">
                <span className="text-[11px] font-black uppercase tracking-wider text-zinc-900 dark:text-zinc-100">
                  {item.label}
                </span>
                <span
                  className={`text-sm font-black font-mono tabular-nums ${
                    item.value < 70
                      ? "text-rose-600 dark:text-rose-400"
                      : "text-[#4c1d95] dark:text-purple-300"
                  }`}
                >
                  {item.value}%
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden mb-1.5">
                <div
                  className="h-full rounded-full transition-[width] duration-300 ease-out"
                  style={{
                    width: `${item.value}%`,
                    backgroundColor: item.barColor,
                  }}
                />
              </div>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 leading-snug">
                {item.hint}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom: Score History Trend Line comparing current score with previous localStorage sessions */}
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

                {/* Subtle horizontal reference lines */}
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

                {areaPath && (
                  <path d={areaPath} fill="url(#healthHistoryGrad)" />
                )}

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
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onMouseLeave={() => setHoveredIdx(null)}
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

              {/* Chronological X-Axis session labels */}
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
    </section>
  );
};
