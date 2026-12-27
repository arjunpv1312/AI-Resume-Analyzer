import React from "react";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FileCheck2,
  Sparkles,
  Wand2,
} from "lucide-react";
import type { AnalysisResult } from "../types";
import {
  computeHealthFromResult,
  ResumeHealthHistoryChart,
} from "./ResumeHealthHistoryChart";

interface ResumeHealthGaugeProps {
  result: AnalysisResult;
  activeVersionId?: string | null;
  historyCount?: number;
  onOpenBuilder?: () => void;
  onInspectReasons?: () => void;
}

export const ResumeHealthGauge: React.FC<ResumeHealthGaugeProps> = ({
  result,
  activeVersionId,
  historyCount = 0,
  onOpenBuilder,
  onInspectReasons,
}) => {
  const {
    formattingScore,
    bulletScore: bulletPointQualityScore,
    healthScore,
  } = computeHealthFromResult(result);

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
              <div
                className="w-full h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden mb-1.5"
                role="progressbar"
                aria-label={item.label}
                aria-valuenow={item.value}
                aria-valuemin={0}
                aria-valuemax={100}
              >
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

      <ResumeHealthHistoryChart
        activeVersionId={activeVersionId}
        historyCount={historyCount}
        healthScore={healthScore}
        formattingScore={formattingScore}
        bulletPointQualityScore={bulletPointQualityScore}
      />
    </section>
  );
};
