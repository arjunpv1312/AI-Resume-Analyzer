import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  X,
  TrendingUp,
  CheckCircle2,
  Check,
  Copy,
  BarChart2,
} from "lucide-react";
import {
  calculateScoreImprovement,
  clampComparisonScore,
  extractDraftBullets,
  HistoryComparisonColumns,
  HistoryContentDiffSection,
  HistoryScoreMetricsGrid,
  type ComparisonMetric,
} from "./HistoryComparisonSections";

export interface AnalysisResult {
  overallScore: number;
  atsCompatibility: number;
  skillsMatch: number;
  formattingHealthScore?: number;
  careerTrajectoryFitScore?: number;
  foundSkills: string[];
  missingSkills: string[];
  atsAnalysis: {
    formattingScore: number;
    keywordDensity: number;
    recommendations: string[];
    topResumeKeywords?: string[];
    jobKeywordsFound?: string[];
    jobKeywordsMissing?: string[];
  };
  summary: string;
  targetRole?: string;
  [key: string]: any;
}

export interface AnalysisHistoryItem {
  id: string;
  date: string;
  fileName: string;
  versionName?: string;
  jobDescription?: string;
  resumeDataSnapshot?: any;
  resumeTextSnapshot?: string;
  result: any;
  [key: string]: any;
}

interface HistoryComparisonModalProps {
  isOpen: boolean;
  onClose: () => void;
  history: AnalysisHistoryItem[];
  initialCompareIds?: string[];
  onLoadVersion?: (item: any) => void;
}

export const HistoryComparisonModal: React.FC<HistoryComparisonModalProps> = ({
  isOpen,
  onClose,
  history,
  initialCompareIds = [],
  onLoadVersion,
}) => {
  const defaultV1 = history.length > 1 ? history[history.length - 1].id : history[0]?.id || "";
  const defaultV2 = history.length > 1 ? history[0].id : history[0]?.id || "";

  const [v1Id, setV1Id] = useState<string>(initialCompareIds[0] || defaultV1);
  const [v2Id, setV2Id] = useState<string>(
    initialCompareIds[1] ||
      (initialCompareIds[0] !== defaultV2 ? defaultV2 : history[1]?.id || defaultV2)
  );
  const [copiedSummary, setCopiedSummary] = useState(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (initialCompareIds.length >= 2) {
      setV1Id(initialCompareIds[0]);
      setV2Id(initialCompareIds[1]);
    } else if (history.length >= 2) {
      if (!v1Id || !history.some((h) => h.id === v1Id)) {
        setV1Id(history[1]?.id || history[0]?.id);
      }
      if (!v2Id || !history.some((h) => h.id === v2Id)) {
        setV2Id(history[0]?.id);
      }
    }
  }, [initialCompareIds, history]);

  const item1 = useMemo(
    () => history.find((h) => h.id === v1Id) || history[1] || history[0],
    [history, v1Id]
  );
  const item2 = useMemo(
    () => history.find((h) => h.id === v2Id) || history[0],
    [history, v2Id]
  );

  if (!isOpen) return null;

  const fmt1 = clampComparisonScore(
    item1?.result?.atsAnalysis?.formattingScore ?? item1?.result?.formattingHealthScore,
    70
  );
  const fmt2 = clampComparisonScore(
    item2?.result?.atsAnalysis?.formattingScore ?? item2?.result?.formattingHealthScore,
    70
  );
  const bpq1 = clampComparisonScore(item1?.result?.atsAnalysis?.bulletPointQualityScore, 70);
  const bpq2 = clampComparisonScore(item2?.result?.atsAnalysis?.bulletPointQualityScore, 70);

  const metrics: ComparisonMetric[] =
    item1 && item2
      ? [
          {
            label: "Overall Match Score",
            v1: clampComparisonScore(item1.result.overallScore),
            v2: clampComparisonScore(item2.result.overallScore),
            ...calculateScoreImprovement(item1.result.overallScore, item2.result.overallScore),
            color: "from-violet-700 to-purple-600",
          },
          {
            label: "ATS Compatibility",
            v1: clampComparisonScore(item1.result.atsCompatibility),
            v2: clampComparisonScore(item2.result.atsCompatibility),
            ...calculateScoreImprovement(
              item1.result.atsCompatibility,
              item2.result.atsCompatibility
            ),
            color: "from-violet-600 to-purple-500",
          },
          {
            label: "Skills Vector Match",
            v1: clampComparisonScore(item1.result.skillsMatch),
            v2: clampComparisonScore(item2.result.skillsMatch),
            ...calculateScoreImprovement(item1.result.skillsMatch, item2.result.skillsMatch),
            color: "from-purple-700 to-violet-500",
          },
          {
            label: "Formatting Health",
            v1: fmt1,
            v2: fmt2,
            ...calculateScoreImprovement(fmt1, fmt2),
            color: "from-zinc-800 to-violet-600 dark:from-violet-500 dark:to-purple-400",
          },
          {
            label: "Bullet Quality",
            v1: bpq1,
            v2: bpq2,
            ...calculateScoreImprovement(bpq1, bpq2),
            color: "from-purple-600 to-rose-500",
          },
        ]
      : [];

  const skills1 = new Set<string>(item1?.result?.foundSkills || []);
  const skills2 = new Set<string>(item2?.result?.foundSkills || []);
  const newlyAddedSkills = Array.from(skills2).filter((s) => !skills1.has(s));

  const missing1: string[] =
    item1?.result?.atsAnalysis?.jobKeywordsMissing || item1?.result?.missingSkills || [];
  const missing2Set = new Set<string>(
    (item2?.result?.atsAnalysis?.jobKeywordsMissing || item2?.result?.missingSkills || []).map(
      (k: string) => k.toLowerCase()
    )
  );
  const resolvedMissingKeywords = missing1.filter(
    (k: string) => !missing2Set.has(k.toLowerCase())
  );

  const bullets1 = extractDraftBullets(item1);
  const bullets2 = extractDraftBullets(item2);

  const handleCopySummary = () => {
    if (!item1 || !item2) return;
    const ovDelta = calculateScoreImprovement(item1.result.overallScore, item2.result.overallScore);
    const atsDelta = calculateScoreImprovement(
      item1.result.atsCompatibility,
      item2.result.atsCompatibility
    );
    const skDelta = calculateScoreImprovement(item1.result.skillsMatch, item2.result.skillsMatch);
    const text = `RESUME VERSION COMPARISON REPORT:
Baseline (${item1.versionName || item1.fileName}): Overall ${clampComparisonScore(item1.result.overallScore)}%, ATS ${clampComparisonScore(item1.result.atsCompatibility)}%, Skills ${clampComparisonScore(item1.result.skillsMatch)}%
Optimized (${item2.versionName || item2.fileName}): Overall ${clampComparisonScore(item2.result.overallScore)}%, ATS ${clampComparisonScore(item2.result.atsCompatibility)}%, Skills ${clampComparisonScore(item2.result.skillsMatch)}%

IMPROVEMENT DELTA:
• Overall Score: ${ovDelta.pts >= 0 ? "+" : ""}${ovDelta.pts} pts (${ovDelta.pct}% change)
• ATS Compatibility: ${atsDelta.pts >= 0 ? "+" : ""}${atsDelta.pts} pts (${atsDelta.pct}% change)
• Skills Match: ${skDelta.pts >= 0 ? "+" : ""}${skDelta.pts} pts (${skDelta.pct}% change)
• Newly Added Skills: ${newlyAddedSkills.join(", ") || "None"}
`;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopiedSummary(true);
    if (copyTimerRef.current !== null) {
      clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = setTimeout(() => {
      copyTimerRef.current = null;
      setCopiedSummary(false);
    }, 2500);
  };

  return (
    <div
      key="history-comparison-backdrop"
      className="fixed inset-0 z-[80] flex items-center justify-center p-3 sm:p-6 bg-black/75 backdrop-blur-sm overflow-y-auto"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="history-comparison-modal-title"
        className="bg-white dark:bg-[#111116] border border-zinc-200 dark:border-zinc-800 rounded-3xl w-full max-w-6xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden my-auto"
      >
        <span className="sr-only" role="status" aria-live="polite">
          {copiedSummary ? "Comparison summary copied to clipboard." : ""}
        </span>

        {/* Header */}
        <div className="px-6 py-5 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#09090b] flex flex-wrap items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-violet-50 dark:bg-violet-950/50 border border-violet-200 dark:border-violet-800/60 text-violet-700 dark:text-violet-400">
              <BarChart2 className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2
                  id="history-comparison-modal-title"
                  className="text-lg sm:text-xl font-black font-display text-zinc-950 dark:text-white"
                >
                  Side-by-Side Version Comparison
                </h2>
                <span className="text-[11px] font-mono uppercase tracking-wider text-violet-700 dark:text-violet-400 flex items-center gap-1">
                  <TrendingUp className="w-3 h-3" /> Delta Intelligence
                </span>
              </div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Compare two resume versions and quantify relative gains across core ATS dimensions
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleCopySummary}
              className="px-3.5 py-2 rounded-xl bg-white dark:bg-[#16161d] hover:bg-zinc-100 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-200 text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer"
              title="Copy comparison summary to clipboard"
            >
              {copiedSummary ? (
                <>
                  <Check className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" />
                  <span className="text-violet-700 dark:text-violet-300">Copied Summary</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-zinc-400" />
                  <span>Copy Summary</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-zinc-500 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
              title="Close"
              aria-label="Close comparison dialog"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Version Selectors Bar */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-2xl bg-zinc-50 dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-extrabold uppercase tracking-widest text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-zinc-400" />
                  Baseline Version (Earlier)
                </span>
                {item1 && onLoadVersion && (
                  <button
                    type="button"
                    onClick={() => {
                      onLoadVersion(item1);
                      onClose();
                    }}
                    className="text-[10px] text-violet-700 dark:text-violet-400 hover:underline font-bold transition-colors cursor-pointer"
                  >
                    Load into Dashboard →
                  </button>
                )}
              </div>
              <select
                aria-label="Select baseline resume version"
                value={v1Id}
                onChange={(e) => setV1Id(e.target.value)}
                className="w-full bg-white dark:bg-[#111116] border border-zinc-300 dark:border-zinc-700 rounded-xl p-2.5 text-xs text-zinc-950 dark:text-white outline-none focus:border-violet-600"
              >
                {history.map((h, idx) => (
                  <option key={`v1-opt-${h.id || idx}-${idx}`} value={h.id}>
                    {h.versionName || `Version ${idx + 1}`} ({h.fileName}) -{" "}
                    {new Date(h.date).toLocaleDateString()} [Score:{" "}
                    {clampComparisonScore(h.result.overallScore)}%]
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-extrabold uppercase tracking-widest text-violet-700 dark:text-violet-400 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-violet-600 dark:bg-violet-400" />
                  Optimized Version (Comparison Target)
                </span>
                {item2 && onLoadVersion && (
                  <button
                    type="button"
                    onClick={() => {
                      onLoadVersion(item2);
                      onClose();
                    }}
                    className="text-[10px] text-violet-700 dark:text-violet-400 hover:underline font-bold transition-colors cursor-pointer"
                  >
                    Load into Dashboard →
                  </button>
                )}
              </div>
              <select
                aria-label="Select target resume version"
                value={v2Id}
                onChange={(e) => setV2Id(e.target.value)}
                className="w-full bg-white dark:bg-[#111116] border border-violet-300 dark:border-violet-700/70 rounded-xl p-2.5 text-xs text-zinc-950 dark:text-white outline-none focus:border-violet-600"
              >
                {history.map((h, idx) => (
                  <option key={`v2-opt-${h.id || idx}-${idx}`} value={h.id}>
                    {h.versionName || `Version ${idx + 1}`} ({h.fileName}) -{" "}
                    {new Date(h.date).toLocaleDateString()} [Score:{" "}
                    {clampComparisonScore(h.result.overallScore)}%]
                  </option>
                ))}
              </select>
            </div>
          </div>

          <HistoryScoreMetricsGrid metrics={metrics} />

          {item1 && item2 && (
            <>
              <HistoryComparisonColumns
                item1={item1}
                item2={item2}
                newlyAddedSkills={newlyAddedSkills}
              />
              <HistoryContentDiffSection
                item1={item1}
                item2={item2}
                resolvedMissingKeywords={resolvedMissingKeywords}
                bullets1={bullets1}
                bullets2={bullets2}
              />
            </>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#09090b] flex items-center justify-between shrink-0">
          <span className="text-xs text-zinc-500 dark:text-zinc-400">
            Selected 2 versions from {history.length} archival snapshots
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-200/60 dark:hover:bg-zinc-800 text-xs font-semibold transition-all cursor-pointer"
            >
              Close View
            </button>
            {item2 && onLoadVersion && (
              <button
                type="button"
                onClick={() => {
                  onLoadVersion(item2);
                  onClose();
                }}
                className="px-5 py-2 rounded-xl bg-violet-700 hover:bg-violet-600 text-white text-xs font-bold transition-all shadow-sm flex items-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Work with Optimized Version</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
