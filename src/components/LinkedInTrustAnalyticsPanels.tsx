import React from "react";
import {
  ShieldCheck,
  Award,
  Briefcase,
  GraduationCap,
  Sliders,
  RotateCcw,
} from "lucide-react";
import {
  NormalizedTrustWeights,
  TRUST_WEIGHT_PRESETS,
  TrustWeights,
  VerificationResult,
} from "../utils/linkedinTrustEngine";
export { TrustAuditTrendChartPanel } from "./LinkedInTrustTrendChartPanel";

interface TrustWeightControlsPanelProps {
  weights: TrustWeights;
  normalizedWeights: NormalizedTrustWeights;
  verificationResult: VerificationResult;
  onSetWeights: (weights: TrustWeights) => void;
  onWeightChange: (key: keyof TrustWeights, value: number) => void;
  onAutoNormalizeWeights: () => void;
  onResetWeights: () => void;
}

export const TrustWeightControlsPanel: React.FC<
  TrustWeightControlsPanelProps
> = ({
  weights,
  normalizedWeights,
  verificationResult,
  onSetWeights,
  onWeightChange,
  onAutoNormalizeWeights,
  onResetWeights,
}) => {
  const factorControls = [
    {
      key: "endorsements" as const,
      label: "Endorsements",
      subtitle: "Skill endorsements & technical competency overlap",
      icon: Award,
      score: verificationResult.endorsementsScore,
      normWeight: normalizedWeights.endorsements,
    },
    {
      key: "workHistory" as const,
      label: "Work History Consistency",
      subtitle: "Company tenure dates & role progression alignment",
      icon: Briefcase,
      score: verificationResult.workHistoryScore,
      normWeight: normalizedWeights.workHistory,
    },
    {
      key: "education" as const,
      label: "Education Verification",
      subtitle: "University degrees, academic credentials & certifications",
      icon: GraduationCap,
      score: verificationResult.educationScore,
      normWeight: normalizedWeights.education,
    },
    {
      key: "identityRole" as const,
      label: "Identity & Role Authenticity",
      subtitle: "Public vanity URL & target title seniority match",
      icon: ShieldCheck,
      score: verificationResult.identityRoleScore,
      normWeight: normalizedWeights.identityRole,
    },
  ];

  return (
    <div className="lg:col-span-6 p-5 rounded-xl bg-zinc-50 dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800 flex flex-col justify-between space-y-4">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-950 dark:text-white flex items-center gap-2">
              <Sliders className="w-4 h-4 text-violet-700 dark:text-violet-400" />
              <span>Trust Factor Weighting Controls</span>
            </h3>
            <p className="text-[11px] text-zinc-600 dark:text-zinc-400 mt-0.5">
              Adjust factor weights to control your Credibility Score.
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onAutoNormalizeWeights}
              className="px-2.5 py-1 rounded-lg bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-[11px] font-semibold text-zinc-700 dark:text-zinc-300 transition-colors cursor-pointer whitespace-nowrap"
            >
              Normalize 100%
            </button>
            <button
              type="button"
              onClick={onResetWeights}
              className="px-2.5 py-1 rounded-lg bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-[11px] font-semibold text-zinc-600 dark:text-zinc-400 transition-colors flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        {/* Quick Weighting Presets */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <span className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400 mr-1">
            Presets:
          </span>
          {TRUST_WEIGHT_PRESETS.map((preset) => {
            const isCurrent =
              weights.endorsements === preset.w.endorsements &&
              weights.workHistory === preset.w.workHistory &&
              weights.education === preset.w.education &&
              weights.identityRole === preset.w.identityRole;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => onSetWeights(preset.w)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors border cursor-pointer ${
                  isCurrent
                    ? "bg-violet-700 text-white border-violet-700"
                    : "bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white border-zinc-200 dark:border-zinc-800"
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        <div className="space-y-3 pt-2">
          {factorControls.map((item) => {
            const IconComponent = item.icon;
            const rawValue = weights[item.key];
            const contribution = ((item.score * item.normWeight) / 100).toFixed(1);
            return (
              <div
                key={item.key}
                className="p-3 rounded-xl bg-white dark:bg-[#111116] border border-zinc-200 dark:border-zinc-800 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <IconComponent className="w-4 h-4 shrink-0 text-violet-700 dark:text-violet-400" />
                    <div className="truncate">
                      <span className="text-xs font-bold text-zinc-950 dark:text-white block truncate">
                        {item.label}
                      </span>
                      <span className="text-[11px] text-zinc-500 dark:text-zinc-400 block truncate">
                        {item.subtitle}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 font-mono tabular-nums text-right">
                    <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                      <strong className="text-zinc-950 dark:text-white">
                        {item.score}%
                      </strong>
                    </span>
                    <span className="text-zinc-400">·</span>
                    <span className="text-xs font-bold text-violet-700 dark:text-violet-300 min-w-[68px]">
                      {item.normWeight}% Wt
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    aria-label={`${item.label} weight`}
                    value={rawValue}
                    onChange={(e) =>
                      onWeightChange(item.key, Number(e.target.value))
                    }
                    className="w-full h-1.5 bg-zinc-200 dark:bg-zinc-800 rounded-lg cursor-pointer accent-violet-600"
                  />
                  <span className="text-[11px] font-mono tabular-nums text-zinc-600 dark:text-zinc-300 w-16 text-right shrink-0">
                    +{contribution} pts
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-600 dark:text-zinc-400 font-mono tabular-nums">
        <span>
          Equal-Weight:{" "}
          <strong className="text-zinc-950 dark:text-white">
            {verificationResult.equalBaselineScore}%
          </strong>
        </span>
        <span>
          Weighted Score:{" "}
          <strong className="text-violet-700 dark:text-violet-300">
            {verificationResult.compositeTrustScore}%
          </strong>
        </span>
      </div>
    </div>
  );
};
