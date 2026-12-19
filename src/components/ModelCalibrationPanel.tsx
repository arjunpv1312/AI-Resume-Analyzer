import React from "react";
import { CheckCircle2, RefreshCw } from "lucide-react";
import {
  clampScorePct,
  clampWeight,
  STRICTNESS_PRESETS,
  WEIGHT_SLIDER_DIMENSIONS,
  type CalibrationStrictness,
  type CalibrationWeights,
} from "../utils/modelCalibrationHelpers";

interface ModelCalibrationPanelProps {
  strictness: CalibrationStrictness;
  weights: CalibrationWeights;
  totalRawWeight: number;
  customFeedback: string;
  isTraining: boolean;
  trainingStep: string;
  trainingProgress: number;
  onSelectPreset: (mode: CalibrationStrictness) => void;
  onChangeWeight: (key: keyof CalibrationWeights, value: number) => void;
  onChangeCustomFeedback: (value: string) => void;
  onTrainModel: () => void;
}

export const ModelCalibrationPanel: React.FC<ModelCalibrationPanelProps> = ({
  strictness,
  weights,
  totalRawWeight,
  customFeedback,
  isTraining,
  trainingStep,
  trainingProgress,
  onSelectPreset,
  onChangeWeight,
  onChangeCustomFeedback,
  onTrainModel,
}) => {
  const safeProgress = clampScorePct(trainingProgress);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Strictness Presets & Custom Feedback */}
        <div className="lg:col-span-6 space-y-5">
          <div>
            <h3 className="text-base font-bold text-zinc-950 dark:text-white">
              1. Select Industry Evaluation Benchmark
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Choose the target hiring bar to calibrate how strictly the model evaluates missing metrics, skill gaps, and structural formatting.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {STRICTNESS_PRESETS.map((preset) => {
              const active = strictness === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onSelectPreset(preset.id)}
                  className={`text-left p-4 rounded-xl border transition-all cursor-pointer ${
                    active
                      ? "bg-violet-50 dark:bg-violet-950/35 border-violet-600 dark:border-violet-500 text-zinc-950 dark:text-white shadow-sm"
                      : "bg-zinc-50 dark:bg-[#16161d] border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:border-violet-300 dark:hover:border-zinc-700"
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold">{preset.title}</span>
                    {active && (
                      <CheckCircle2 className="w-4 h-4 text-violet-600 dark:text-violet-400" />
                    )}
                  </div>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400 leading-relaxed">
                    {preset.desc}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="pt-2">
            <label
              htmlFor="model-custom-directive"
              className="block text-xs font-bold uppercase tracking-wider text-zinc-700 dark:text-zinc-300 mb-1.5"
            >
              2. Custom Model Training Directive / Reasoning Feedback
            </label>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mb-2">
              Specify evaluation priorities (e.g., "Focus on backend scalability, Kubernetes, and flag bullets without % or $ metrics").
            </p>
            <textarea
              id="model-custom-directive"
              rows={3}
              value={customFeedback}
              onChange={(e) => onChangeCustomFeedback(e.target.value)}
              placeholder="e.g., Prioritize distributed systems, cloud cost optimization, and strict XYZ bullet quantification..."
              className="w-full rounded-xl bg-zinc-50 dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800 focus:border-violet-600 dark:focus:border-violet-500 focus:outline-none p-3 text-xs text-zinc-950 dark:text-white placeholder-zinc-400 dark:placeholder-zinc-500"
            />
          </div>
        </div>

        {/* Right Column: Neural Feature Weight Sliders */}
        <div className="lg:col-span-6 bg-zinc-50/70 dark:bg-[#16161d] border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-zinc-950 dark:text-white">
                3. Scoring Dimension Weights
              </h3>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                Fine-tune how each dimension contributes to the composite 0–100 score.
              </p>
            </div>
            <span className="text-xs font-mono px-2.5 py-1 rounded bg-white dark:bg-[#09090b] text-violet-700 dark:text-violet-300 border border-zinc-200 dark:border-zinc-800">
              Auto-Normalized (100%)
            </span>
          </div>

          {WEIGHT_SLIDER_DIMENSIONS.map((slider) => {
            const rawVal = weights[slider.key];
            const normalizedPct = Math.round((rawVal / totalRawWeight) * 100);
            const sliderId = `weight-slider-${slider.key}`;
            return (
              <div key={slider.key} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <label
                    htmlFor={sliderId}
                    className="text-zinc-700 dark:text-zinc-300 font-medium"
                  >
                    {slider.label}
                  </label>
                  <span className="font-mono text-violet-700 dark:text-violet-400 font-bold tabular-nums">
                    {normalizedPct}%
                  </span>
                </div>
                <input
                  id={sliderId}
                  type="range"
                  min={5}
                  max={60}
                  value={rawVal}
                  onChange={(e) => onChangeWeight(slider.key, clampWeight(Number(e.target.value)))}
                  className="w-full accent-violet-600 cursor-pointer"
                />
              </div>
            );
          })}

          <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
              Training updates model weights and immediately re-audits your resume.
            </div>

            <button
              type="button"
              disabled={isTraining}
              onClick={onTrainModel}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-violet-700 hover:bg-violet-600 disabled:opacity-60 text-white text-xs font-bold uppercase tracking-wider shadow-sm transition-all cursor-pointer shrink-0"
            >
              <RefreshCw
                className={`w-4 h-4 ${isTraining ? "animate-spin" : ""}`}
              />
              {isTraining
                ? "Training & Recalibrating..."
                : "Train Model & Re-Score Resume"}
            </button>
          </div>

          {isTraining && (
            <div className="space-y-2 pt-2">
              <div className="flex items-center justify-between text-xs text-violet-700 dark:text-violet-300 font-mono">
                <span>{trainingStep}</span>
                <span className="tabular-nums">{safeProgress}%</span>
              </div>
              <div
                role="progressbar"
                aria-valuenow={safeProgress}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Model recalibration progress"
                className="w-full h-2 bg-zinc-200 dark:bg-zinc-800 rounded-full overflow-hidden"
              >
                <div
                  className="h-full bg-violet-600 transition-all duration-300"
                  style={{ width: `${safeProgress}%` }}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
