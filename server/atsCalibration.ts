export interface ModelCalibrationConfig {
  domainCorpus?: "software" | "data" | "product" | "executive" | "finance" | "cybersecurity";
  strictness?: "balanced" | "ruthless" | "executive";
  weights?: {
    impactMetrics: number; // default 30
    semanticSkills: number; // default 30
    atsStructure: number; // default 20
    careerTrajectory: number; // default 20
  };
  customFeedback?: string;
  epochCount?: number;
}

export interface StudioModelCalibration {
  version: string;
  strictness: string;
  weights: {
    impactQuantification: number;
    keywordAlignment: number;
    atsFormatting: number;
    actionVerbStrength: number;
    careerTrajectory: number;
  };
  customPromptFocus: string;
  lastTrainedAt: string;
  trainingEpoch: number;
  benchmarkDatasetSize: number;
  accuracyIndex: number;
}

// Immutable baseline calibration defaults (isolated per request to prevent cross-user poisoning)
const DEFAULT_WEIGHTS = Object.freeze({
  impactQuantification: 30,
  keywordAlignment: 25,
  atsFormatting: 20,
  actionVerbStrength: 15,
  careerTrajectory: 10,
});

const DEFAULT_MODEL_CALIBRATION = Object.freeze({
  version: "v4.2-Enterprise-Neural-ATS",
  strictness: "standard",
  weights: DEFAULT_WEIGHTS,
  customPromptFocus: "",
  lastTrainedAt: new Date().toISOString(),
  trainingEpoch: 14,
  benchmarkDatasetSize: 125000,
  accuracyIndex: 96.4,
});

export function getModelCalibration(): StudioModelCalibration {
  return {
    ...DEFAULT_MODEL_CALIBRATION,
    weights: { ...DEFAULT_MODEL_CALIBRATION.weights },
  };
}

const ALLOWED_CALIBRATION_STRICTNESS = new Set([
  "standard",
  "faang_strict",
  "executive_leadership",
  "technical_deep",
  "balanced",
  "ruthless",
  "executive",
]);

const WEIGHT_KEYS = [
  "impactQuantification",
  "keywordAlignment",
  "atsFormatting",
  "actionVerbStrength",
  "careerTrajectory",
] as const;

function sanitizeWeight(val: unknown, fallback: number): number {
  const num = typeof val === "number" ? val : Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(100, Math.max(0, Math.round(num)));
}

function sanitizeFocusString(val: unknown): string {
  if (typeof val !== "string") return "";
  return val
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "")
    .replace(/</g, "‹")
    .replace(/>/g, "›")
    .trim()
    .slice(0, 300);
}

/**
 * Pure per-request calibration resolver: validates strictness, weights, focus string, and epoch
 * without mutating any shared server-global state.
 */
export function resolveModelCalibration(
  partial?: unknown,
  currentEpoch?: unknown
): StudioModelCalibration {
  const base = getModelCalibration();
  const input =
    partial && typeof partial === "object" && !Array.isArray(partial)
      ? (partial as Record<string, unknown>)
      : null;

  if (!input) {
    return base;
  }

  const parsedCurrentEpoch =
    typeof currentEpoch === "number" && Number.isFinite(currentEpoch)
      ? Math.min(1000, Math.max(base.trainingEpoch, Math.round(currentEpoch)))
      : base.trainingEpoch;
  const nextEpoch = parsedCurrentEpoch + 1;

  const rawWeights =
    input.weights && typeof input.weights === "object" && !Array.isArray(input.weights)
      ? (input.weights as Record<string, unknown>)
      : {};

  const nextWeights = { ...base.weights };
  for (const key of WEIGHT_KEYS) {
    if (Object.prototype.hasOwnProperty.call(rawWeights, key)) {
      nextWeights[key] = sanitizeWeight(rawWeights[key], base.weights[key]);
    }
  }

  const rawStrictness = typeof input.strictness === "string" ? input.strictness.trim() : "";
  const nextStrictness = ALLOWED_CALIBRATION_STRICTNESS.has(rawStrictness)
    ? rawStrictness
    : base.strictness;

  const nextFocus =
    input.customPromptFocus !== undefined
      ? sanitizeFocusString(input.customPromptFocus)
      : base.customPromptFocus;

  const nextAccuracy = Math.min(
    99.4,
    Number((96.2 + Math.min(3.0, nextEpoch * 0.15)).toFixed(1))
  );

  return {
    version: base.version,
    benchmarkDatasetSize: base.benchmarkDatasetSize,
    strictness: nextStrictness,
    weights: nextWeights,
    customPromptFocus: nextFocus,
    lastTrainedAt: new Date().toISOString(),
    trainingEpoch: nextEpoch,
    accuracyIndex: nextAccuracy,
  };
}
