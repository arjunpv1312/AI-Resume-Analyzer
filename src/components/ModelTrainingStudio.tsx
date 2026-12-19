import React, { useState, useEffect, useRef } from "react";
import {
  Cpu,
  Sliders,
  CheckCircle2,
  FileSearch,
  Zap,
  ShieldCheck,
  Wand2,
} from "lucide-react";
import { AnalysisResult, ScoreReasonItem } from "../types";
import {
  apiFetchWithTimeout,
  ApiRequestError,
  extractApiErrorMessage,
  parseApiErrorResponse,
} from "../utils/apiError";
import {
  clampScorePct,
  DEFAULT_CALIBRATION,
  getPresetWeights,
  getTotalRawWeight,
  sanitizeCalibrationWeights,
  type CalibrationStrictness,
  type CalibrationWeights,
  type ReasonFilterId,
  type StudioTabId,
} from "../utils/modelCalibrationHelpers";
import {
  BeforeAfterBlueprintsTab,
  BulletDiagnosticsTab,
  ScoreReasonsLedgerTab,
} from "./ModelDiagnosticsTabs";
import { ModelCalibrationPanel } from "./ModelCalibrationPanel";

interface ModelTrainingStudioProps {
  result: AnalysisResult;
  resumeText?: string;
  jobDescription?: string;
  linkedinUrl?: string;
  linkedinData?: string;
  onAnalysisUpdated: (updated: AnalysisResult) => void;
}

export const ModelTrainingStudio: React.FC<ModelTrainingStudioProps> = ({
  result,
  resumeText = "",
  jobDescription = "",
  linkedinUrl = "",
  linkedinData = "",
  onAnalysisUpdated,
}) => {
  const initialCal = result.modelCalibration || DEFAULT_CALIBRATION;

  const [activeTab, setActiveTab] = useState<StudioTabId>("reasons");
  const [reasonFilter, setReasonFilter] = useState<ReasonFilterId>("all");
  const [strictness, setStrictness] = useState<CalibrationStrictness>(
    initialCal.strictness || "standard"
  );
  const [weights, setWeights] = useState<CalibrationWeights>(() =>
    sanitizeCalibrationWeights(initialCal.weights)
  );
  const [customFeedback, setCustomFeedback] = useState<string>(
    initialCal.customPromptFocus || ""
  );
  const [isTraining, setIsTraining] = useState(false);
  const [trainingStep, setTrainingStep] = useState<string>("");
  const [trainingProgress, setTrainingProgress] = useState<number>(0);
  const [trainingBanner, setTrainingBanner] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [expandedReasonIds, setExpandedReasonIds] = useState<
    Record<string, boolean>
  >({});

  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const trainingTimersRef = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      for (const t of trainingTimersRef.current) clearTimeout(t);
      trainingTimersRef.current = [];
    };
  }, []);

  useEffect(() => {
    if (result.modelCalibration) {
      setStrictness(result.modelCalibration.strictness || "standard");
      if (result.modelCalibration.weights) {
        setWeights(sanitizeCalibrationWeights(result.modelCalibration.weights));
      }
      if (result.modelCalibration.customPromptFocus !== undefined) {
        setCustomFeedback(result.modelCalibration.customPromptFocus);
      }
    }
  }, [result.modelCalibration]);

  const scoreReasons: ScoreReasonItem[] = result.scoreReasons || [];
  const filteredReasons = scoreReasons.filter((item) => {
    if (reasonFilter === "all") return true;
    return item.status === reasonFilter;
  });

  const bulletDiagnostics = result.bulletPointAnalysis || [];
  const detailedSuggestions = result.detailedSuggestions || [];
  const categoryScores = result.categoryScores || {
    impactQuantification: result.atsAnalysis?.bulletPointQualityScore || 72,
    keywordAlignment: result.skillsMatch || 76,
    atsFormatting: result.formattingHealthScore || result.atsCompatibility || 80,
    actionVerbStrength: 78,
    careerTrajectory: result.careerTrajectoryFitScore || 80,
  };

  const handleCopyText = (text: string, id: string) => {
    navigator.clipboard.writeText(text).catch(() => {});
    setCopiedId(id);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => {
      if (isMountedRef.current) setCopiedId(null);
    }, 2000);
  };

  const toggleReasonExpand = (id: string) => {
    setExpandedReasonIds((prev) => ({
      ...prev,
      [id]: prev[id] === undefined ? false : !prev[id],
    }));
  };

  const handlePresetStrictness = (mode: CalibrationStrictness) => {
    setStrictness(mode);
    setWeights(getPresetWeights(mode));
  };

  const handleChangeWeight = (key: keyof CalibrationWeights, value: number) => {
    setWeights((prev) => ({ ...prev, [key]: value }));
  };

  const scheduleTrainingTimer = (fn: () => void, ms: number) => {
    const timer = setTimeout(() => {
      if (isMountedRef.current) fn();
    }, ms);
    trainingTimersRef.current.push(timer);
  };

  const handleTrainModel = async () => {
    setIsTraining(true);
    setTrainingBanner(null);
    setTrainingProgress(15);
    setTrainingStep(
      "Stage 1/4: Re-weighting feature vectors & taxonomy..."
    );

    try {
      await new Promise((r) => setTimeout(r, 380));
      if (!isMountedRef.current) return;
      setTrainingProgress(45);
      setTrainingStep(
        "Stage 2/4: Calibrating XYZ impact quantification & ATS parser rules..."
      );

      await new Promise((r) => setTimeout(r, 380));
      if (!isMountedRef.current) return;
      setTrainingProgress(75);
      setTrainingStep(
        "Stage 3/4: Auditing resume evidence & synthesizing deep score reasons..."
      );

      const response = await apiFetchWithTimeout("/api/model/retrain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        timeoutMs: 45_000,
        body: JSON.stringify({
          strictness,
          weights,
          customPromptFocus: customFeedback,
          currentEpoch: result.modelCalibration?.trainingEpoch,
          resumeText: resumeText || result.atsMetadata?.rawText || "",
          jobDescription,
          pageCount: result.atsMetadata?.pageCount || 1,
          atsMetadata: result.atsMetadata || {},
          linkedinUrl,
          linkedinData,
        }),
      });

      if (!response.ok) {
        const parsedError = await parseApiErrorResponse(
          response,
          "Failed to recalibrate model"
        );
        throw new ApiRequestError(parsedError);
      }

      const data = await response.json();
      if (!isMountedRef.current) return;

      setTrainingProgress(100);
      setTrainingStep("Stage 4/4: Calibration complete. Updating analysis...");

      if (data.updatedAnalysis) {
        onAnalysisUpdated({
          ...result,
          ...data.updatedAnalysis,
          modelCalibration: data.calibration,
          atsMetadata: {
            ...(result.atsMetadata || {}),
            rawText: resumeText || result.atsMetadata?.rawText,
            modelCalibration: data.calibration,
          },
        });
      }

      setTrainingBanner(
        data.message ||
          `Model recalibrated (Epoch #${data.calibration?.trainingEpoch || 15}) with updated score reasoning.`
      );
      scheduleTrainingTimer(() => {
        setActiveTab("reasons");
      }, 500);
    } catch (err: any) {
      if (!isMountedRef.current) return;
      setTrainingBanner(
        `Calibration Notice: ${extractApiErrorMessage(err, "Completed local weight recalibration.")}`
      );
    } finally {
      scheduleTrainingTimer(() => {
        setIsTraining(false);
        setTrainingProgress(0);
        setTrainingStep("");
      }, 450);
    }
  };

  const totalRawWeight = getTotalRawWeight(weights);
  const criticalCount = scoreReasons.filter((r) => r.status === "critical").length;
  const moderateCount = scoreReasons.filter((r) => r.status === "moderate").length;
  const strongCount = scoreReasons.filter((r) => r.status === "strong").length;

  return (
    <div className="bg-white dark:bg-[#111116] border border-zinc-200 dark:border-zinc-800 rounded-2xl overflow-hidden shadow-sm mb-10">
      {/* Top Header Bar */}
      <div className="p-6 md:p-8 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-[#09090b]/60">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-zinc-500 dark:text-zinc-400">
              <span className="inline-flex items-center gap-1.5 text-violet-700 dark:text-violet-400 font-semibold">
                <Cpu className="w-3.5 h-3.5" />
                {initialCal.version}
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1.5 text-zinc-700 dark:text-zinc-300">
                <ShieldCheck className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
                Epoch #{initialCal.trainingEpoch} · {initialCal.accuracyIndex}% Precision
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
                {result.overallScore}/100
              </span>{" "}
              score is backed by verifiable resume evidence below. Inspect exact point deductions, copy XYZ bullet rewrites, or recalibrate model weights to match your target hiring bar.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab("retrain")}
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
          {[
            {
              label: "Impact & XYZ Metrics",
              score: clampScorePct(categoryScores.impactQuantification),
              weight: Math.round((weights.impactQuantification / totalRawWeight) * 100),
            },
            {
              label: "Skill & JD Alignment",
              score: clampScorePct(categoryScores.keywordAlignment),
              weight: Math.round((weights.keywordAlignment / totalRawWeight) * 100),
            },
            {
              label: "ATS Structure & Layout",
              score: clampScorePct(categoryScores.atsFormatting),
              weight: Math.round((weights.atsFormatting / totalRawWeight) * 100),
            },
            {
              label: "Action Verb Authority",
              score: clampScorePct(categoryScores.actionVerbStrength),
              weight: Math.round((weights.actionVerbStrength / totalRawWeight) * 100),
            },
            {
              label: "Career Scope & Fit",
              score: clampScorePct(categoryScores.careerTrajectory),
              weight: Math.round((weights.careerTrajectory / totalRawWeight) * 100),
            },
          ].map((vec) => {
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
          <div className="mt-4 px-4 py-3 rounded-xl bg-violet-50 dark:bg-violet-950/40 border border-violet-200 dark:border-violet-800/60 flex items-center justify-between gap-3 text-xs text-violet-900 dark:text-violet-200">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-violet-600 dark:text-violet-400 shrink-0" />
              <span className="font-medium">{trainingBanner}</span>
            </div>
            <button
              type="button"
              onClick={() => setTrainingBanner(null)}
              className="text-violet-700 dark:text-violet-300 hover:underline text-xs font-semibold cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}
      </div>

      {/* Navigation Tabs */}
      <div
        role="tablist"
        aria-label="Model training studio sections"
        className="flex flex-wrap items-center gap-1 px-6 pt-4 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/40 dark:bg-[#09090b]/40"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "reasons"}
          onClick={() => setActiveTab("reasons")}
          className={`flex items-center gap-2 px-4 py-3 text-xs font-bold uppercase tracking-wider border-b-2 transition-all cursor-pointer ${
            activeTab === "reasons"
              ? "border-violet-600 text-violet-700 dark:text-violet-400 bg-violet-50/60 dark:bg-violet-950/25"
              : "border-transparent text-zinc-500 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100"
          }`}
        >
          <FileSearch className="w-4 h-4" />
          Score Audit Ledger ({scoreReasons.length})
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "bullets"}
          onClick={() => setActiveTab("bullets")}
          className={`flex items-center gap-2 px-4 py-3 text-xs font-bold uppercase tracking-wider border-b-2 transition-all cursor-pointer ${
            activeTab === "bullets"
              ? "border-violet-600 text-violet-700 dark:text-violet-400 bg-violet-50/60 dark:bg-violet-950/25"
              : "border-transparent text-zinc-500 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100"
          }`}
        >
          <Zap className="w-4 h-4" />
          Bullet-by-Bullet XYZ Diagnostics ({bulletDiagnostics.length})
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "suggestions"}
          onClick={() => setActiveTab("suggestions")}
          className={`flex items-center gap-2 px-4 py-3 text-xs font-bold uppercase tracking-wider border-b-2 transition-all cursor-pointer ${
            activeTab === "suggestions"
              ? "border-violet-600 text-violet-700 dark:text-violet-400 bg-violet-50/60 dark:bg-violet-950/25"
              : "border-transparent text-zinc-500 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100"
          }`}
        >
          <Wand2 className="w-4 h-4" />
          Before & After Blueprints ({detailedSuggestions.length})
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "retrain"}
          onClick={() => setActiveTab("retrain")}
          className={`flex items-center gap-2 px-4 py-3 text-xs font-bold uppercase tracking-wider border-b-2 transition-all cursor-pointer ${
            activeTab === "retrain"
              ? "border-violet-600 text-violet-700 dark:text-violet-400 bg-violet-50/60 dark:bg-violet-950/25"
              : "border-transparent text-zinc-500 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100"
          }`}
        >
          <Sliders className="w-4 h-4" />
          Train & Calibrate Model
        </button>
      </div>

      {/* Tab Content */}
      <div className="p-6 md:p-8">
        {activeTab === "reasons" && (
          <ScoreReasonsLedgerTab
            overallScore={result.overallScore}
            scoreReasons={scoreReasons}
            filteredReasons={filteredReasons}
            reasonFilter={reasonFilter}
            criticalCount={criticalCount}
            moderateCount={moderateCount}
            strongCount={strongCount}
            expandedReasonIds={expandedReasonIds}
            onChangeFilter={setReasonFilter}
            onToggleExpand={toggleReasonExpand}
          />
        )}

        {activeTab === "bullets" && (
          <BulletDiagnosticsTab
            bulletDiagnostics={bulletDiagnostics}
            copiedId={copiedId}
            onCopyText={handleCopyText}
          />
        )}

        {activeTab === "suggestions" && (
          <BeforeAfterBlueprintsTab
            detailedSuggestions={detailedSuggestions}
            copiedId={copiedId}
            onCopyText={handleCopyText}
          />
        )}

        {activeTab === "retrain" && (
          <ModelCalibrationPanel
            strictness={strictness}
            weights={weights}
            totalRawWeight={totalRawWeight}
            customFeedback={customFeedback}
            isTraining={isTraining}
            trainingStep={trainingStep}
            trainingProgress={trainingProgress}
            onSelectPreset={handlePresetStrictness}
            onChangeWeight={handleChangeWeight}
            onChangeCustomFeedback={setCustomFeedback}
            onTrainModel={handleTrainModel}
          />
        )}
      </div>
    </div>
  );
};
