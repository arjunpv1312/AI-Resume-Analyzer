import type { ModelCalibrationConfig } from "../types";

export type CalibrationStrictness =
  | "standard"
  | "faang_strict"
  | "executive_leadership"
  | "technical_deep";

export type CalibrationWeights = {
  impactQuantification: number;
  keywordAlignment: number;
  atsFormatting: number;
  actionVerbStrength: number;
  careerTrajectory: number;
};

export type StudioTabId = "reasons" | "bullets" | "suggestions" | "retrain";
export type ReasonFilterId = "all" | "critical" | "moderate" | "strong";

export const DEFAULT_CALIBRATION: ModelCalibrationConfig = {
  version: "v4.2-Enterprise-Neural-ATS",
  strictness: "standard",
  weights: {
    impactQuantification: 30,
    keywordAlignment: 25,
    atsFormatting: 20,
    actionVerbStrength: 15,
    careerTrajectory: 10,
  },
  customPromptFocus: "",
  lastTrainedAt: new Date().toISOString(),
  trainingEpoch: 14,
  benchmarkDatasetSize: 125000,
  accuracyIndex: 96.4,
};

export const STRICTNESS_PRESETS: Array<{
  id: CalibrationStrictness;
  title: string;
  desc: string;
}> = [
  {
    id: "standard",
    title: "Enterprise Standard",
    desc: "Balanced Fortune 500 Workday / Greenhouse ATS calibration.",
  },
  {
    id: "faang_strict",
    title: "FAANG / Tier-1 Bar",
    desc: "Strict XYZ metric density, scale multipliers, and system depth.",
  },
  {
    id: "executive_leadership",
    title: "Executive & Staff+",
    desc: "Prioritizes organizational scope, P&L ROI, and strategic narrative.",
  },
  {
    id: "technical_deep",
    title: "Deep Technical Stack",
    desc: "Heavily weights engineering tools, cloud architecture & CI/CD.",
  },
];

export const WEIGHT_SLIDER_DIMENSIONS: Array<{
  key: keyof CalibrationWeights;
  label: string;
}> = [
  { key: "impactQuantification", label: "Impact & XYZ Metric Density" },
  { key: "keywordAlignment", label: "Technical & JD Skill Alignment" },
  { key: "atsFormatting", label: "ATS Structural & Parsing Compliance" },
  { key: "actionVerbStrength", label: "Executive Action Verb Authority" },
  { key: "careerTrajectory", label: "Career Trajectory & Role Scope" },
];

export function clampScorePct(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(100, Math.max(0, value));
}

export function clampWeight(value: number): number {
  if (!Number.isFinite(value)) return 15;
  return Math.min(60, Math.max(5, Math.round(value)));
}

export function getPresetWeights(mode: CalibrationStrictness): CalibrationWeights {
  if (mode === "faang_strict") {
    return {
      impactQuantification: 38,
      keywordAlignment: 26,
      atsFormatting: 16,
      actionVerbStrength: 12,
      careerTrajectory: 8,
    };
  }
  if (mode === "executive_leadership") {
    return {
      impactQuantification: 34,
      keywordAlignment: 18,
      atsFormatting: 16,
      actionVerbStrength: 16,
      careerTrajectory: 16,
    };
  }
  if (mode === "technical_deep") {
    return {
      impactQuantification: 28,
      keywordAlignment: 36,
      atsFormatting: 16,
      actionVerbStrength: 10,
      careerTrajectory: 10,
    };
  }
  return {
    impactQuantification: 30,
    keywordAlignment: 25,
    atsFormatting: 20,
    actionVerbStrength: 15,
    careerTrajectory: 10,
  };
}

export function getTotalRawWeight(weights: CalibrationWeights): number {
  const sum =
    weights.impactQuantification +
    weights.keywordAlignment +
    weights.atsFormatting +
    weights.actionVerbStrength +
    weights.careerTrajectory;
  return Number.isFinite(sum) && sum > 0 ? sum : 100;
}

export function sanitizeCalibrationWeights(
  raw?: Partial<CalibrationWeights>
): CalibrationWeights {
  return {
    impactQuantification: clampWeight(raw?.impactQuantification ?? 30),
    keywordAlignment: clampWeight(raw?.keywordAlignment ?? 25),
    atsFormatting: clampWeight(raw?.atsFormatting ?? 20),
    actionVerbStrength: clampWeight(raw?.actionVerbStrength ?? 15),
    careerTrajectory: clampWeight(raw?.careerTrajectory ?? 10),
  };
}
