import React from "react";
import { Cpu, Sliders, CheckCircle2, ShieldCheck } from "lucide-react";
import {
  clampScorePct,
  type CalibrationStrictness,
  type CalibrationWeights,
  type StudioTabId,
} from "../utils/modelCalibrationHelpers";

export interface ModelStudioCategoryScores {
  impactQuantification: number;
  keywordAlignment: number;
  atsFormatting: number;
  actionVerbStrength: number;
  careerTrajectory: number;
}

interface ModelStudioHeaderProps {
  version: string;
  trainingEpoch: number;
  accuracyIndex: number;
  strictness: CalibrationStrictness;
  overallScore: number;
  activeTab: StudioTabId;
  categoryScores: ModelStudioCategoryScores;
  weights: CalibrationWeights;
  totalRawWeight: number;
  trainingBanner: string | null;
  onOpenRetrain: () => void;
  onDismissBanner: () => void;
}

export const ModelStudioHeader: React.FC<ModelStudioHeaderProps> = ({
  version,
  trainingEpoch,
  accuracyIndex,
  strictness,
  overallScore,
  activeTab,
  categoryScores,
  weights,
  totalRawWeight,
  trainingBanner,
  onOpenRetrain,
  onDismissBanner,
}) => {
  const safeTotalWeight = totalRawWeight > 0 ? totalRawWeight : 1;

  const vectors = [
    {
      label: "Impact & XYZ Metrics",
      score: clampScorePct(categoryScores.impactQuantification),
      weight: Math.round((weights.impactQuantification / safeTotalWeight) * 100),
    },
    {
      label: "Skill & JD Alignment",
      score: clampScorePct(categoryScores.keywordAlignment),
      weight: Math.round((weights.keywordAlignment / safeTotalWeight) * 100),
    },
    {
      label: "ATS Structure & Layout",
      score: clampScorePct(categoryScores.atsFormatting),
      weight: Math.round((weights.atsFormatting / safeTotalWeight) * 100),
    },
    {
      label: "Action Verb Authority",
      score: clampScorePct(categoryScores.actionVerbStrength),
      weight: Math.round((weights.actionVerbStrength / safeTotalWeight) * 100),
    },
    {
      label: "Career Scope & Fit",
      score: clampScorePct(categoryScores.careerTrajectory),
      weight: Math.round((weights.careerTrajectory / safeTotalWeight) * 100),
    },
  ];

  return (
    <div className="p-6 md:p-8 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-[#09090b]/60">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-zinc-500 dark:text-zinc-400">
            <span className="inline-flex items-center gap-1.5 text-violet-700 dark:text-violet-400 font-semibold">
              <Cpu className="w-3.5 h-3.5" />
              {version}
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1.5 text-zinc-700 dark:text-zinc-300">
              <ShieldCheck className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
              Epoch #{trainingEpoch} · {accuracyIndex}% Precision
            </span>
            <span aria-hidden="true">·</span>
            <span className="uppercase tracking-wider">
              Mode: {strictness.replace("_", " ")}
            </span>
          </div>
          <h2 className="text-xl md:text-2xl font-bold text-zinc-950 dark:text-white tracking-tight">
            Deep Score Reasoning & Model Calibration Studio
          </h2>
          <p className="text-sm text-zinc-600 dark:text-zinc-400 max-w-3xl leading-relaxed">
            Every point in your{" "}
            <span className="text-zinc-950 dark:text-white font-semibold tabular-nums">
              {overallScore}/100
            </span>{" "}
            score is backed by verifiable resume evidence below. Inspect exact point deductions, copy XYZ bullet rewrites, or recalibrate model weights to match your target hiring bar.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenRetrain}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
              activeTab === "retrain"
                ? "bg-violet-700 dark:bg-violet-600 text-white shadow-sm"
                : "bg-violet-50 dark:bg-violet-950/40 hover:bg-violet-100 dark:hover:bg-violet-950/70 text-violet-700 dark:text-violet-300 border border-violet-200 dark:border-violet-800/60"
            }`}
          >
            <Sliders className="w-4 h-4" />
            Retrain & Calibrate Model
          </button>
        </div>
      </div>

      {/* 5-Vector Sub-Score Telemetry Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 mt-6 pt-6 border-t border-zinc-200 dark:border-zinc-800">
        {vectors.map((vec) => {
          const color =
            vec.score >= 82
              ? "text-violet-700 dark:text-violet-400"
              : vec.score >= 68
              ? "text-purple-700 dark:text-purple-400"
              : "text-rose-700 dark:text-rose-400";
          const barColor =
            vec.score >= 82
              ? "bg-violet-600 dark:bg-violet-500"
              : vec.score >= 68
              ? "bg-purple-500 dark:bg-purple-400"
              : "bg-rose-600 dark:bg-rose-500";
          return (
            <div
              key={vec.label}
              className="bg-white dark:bg-[#16161d] border border-zinc-200 dark:border-zinc-800 rounded-xl p-3.5"
            >
              <div className="flex items-center justify-between text-xs text-zinc-600 dark:text-zinc-400 mb-1">
                <span className="truncate font-medium">{vec.label}</span>
                <span className="font-mono text-[11px] text-zinc-500 tabular-nums">
                  {vec.weight}% W
                </span>
              </div>
              <div className="flex items-baseline justify-between">
                <span className={`text-lg font-bold font-mono tabular-nums ${color}`}>
                  {vec.score}/100
                </span>
                <span className="text-[11px] text-zinc-500 tabular-nums">
                  +{Math.round((vec.score * vec.weight) / 100)} pts
                </span>
              </div>
              <div className="w-full h-1.5 bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden mt-2">
                <div
                  className={`h-full ${barColor} transition-all duration-500`}
                  style={{ width: `${Math.max(5, vec.score)}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {trainingBanner && (
        <div
          role="status"
          className="mt-4 px-4 py-3 rounded-xl bg-violet-50 dark:bg-violet-950/40 border border-violet-200 dark:border-violet-800/60 flex items-center justify-between gap-3 text-xs text-violet-900 dark:text-violet-200"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-violet-600 dark:text-violet-400 shrink-0" />
            <span className="font-medium">{trainingBanner}</span>
          </div>
          <button
            type="button"
            onClick={onDismissBanner}
            className="text-violet-700 dark:text-violet-300 hover:underline text-xs font-semibold cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}
    </div>
  );
};
