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
  extractDraftBullets,
  HistoryComparisonColumns,
  HistoryContentDiffSection,
  HistoryScoreMetricsGrid,
} from "./HistoryComparisonSections";
import {
  buildComparisonMetrics,
  buildComparisonReportText,
  computeVersionDiffHighlights,
} from "./historyComparisonUtils";
import { HistoryVersionSelectorsBar } from "./HistoryVersionSelectorsBar";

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

  const metrics = buildComparisonMetrics(item1, item2);
  const { newlyAddedSkills, resolvedMissingKeywords } =
    computeVersionDiffHighlights(item1, item2);

  const bullets1 = extractDraftBullets(item1);
  const bullets2 = extractDraftBullets(item2);

  const handleCopySummary = () => {
    if (!item1 || !item2) return;
    const text = buildComparisonReportText(item1, item2, newlyAddedSkills);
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
          <HistoryVersionSelectorsBar
            history={history}
            v1Id={v1Id}
            v2Id={v2Id}
            item1={item1}
            item2={item2}
            onChangeV1={setV1Id}
            onChangeV2={setV2Id}
            onLoadVersion={onLoadVersion}
            onClose={onClose}
          />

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
