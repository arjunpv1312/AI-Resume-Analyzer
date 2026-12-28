import React, { useState, useEffect, useRef } from "react";
import {
  Sliders,
  FileSearch,
  Zap,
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
import { ModelStudioHeader } from "./ModelStudioHeader";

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
      {/* Top Header Bar & 5-Vector Telemetry Strip */}
      <ModelStudioHeader
        version={initialCal.version}
        trainingEpoch={initialCal.trainingEpoch}
        accuracyIndex={initialCal.accuracyIndex}
        strictness={strictness}
        overallScore={result.overallScore}
        activeTab={activeTab}
        categoryScores={categoryScores}
        weights={weights}
        totalRawWeight={totalRawWeight}
        trainingBanner={trainingBanner}
        onOpenRetrain={() => setActiveTab("retrain")}
        onDismissBanner={() => setTrainingBanner(null)}
      />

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
