import React from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  XCircle,
} from "lucide-react";
import type { ScoreReasonItem } from "../types";
import type { ReasonFilterId } from "../utils/modelCalibrationHelpers";

export interface ScoreReasonsLedgerTabProps {
  overallScore: number;
  scoreReasons: ScoreReasonItem[];
  filteredReasons: ScoreReasonItem[];
  reasonFilter: ReasonFilterId;
  criticalCount: number;
  moderateCount: number;
  strongCount: number;
  expandedReasonIds: Record<string, boolean>;
  onChangeFilter: (filter: ReasonFilterId) => void;
  onToggleExpand: (id: string) => void;
}

export const ScoreReasonsLedgerTab: React.FC<ScoreReasonsLedgerTabProps> = ({
  overallScore,
  scoreReasons,
  filteredReasons,
  reasonFilter,
  criticalCount,
  moderateCount,
  strongCount,
  expandedReasonIds,
  onChangeFilter,
  onToggleExpand,
}) => {
  const safeScoreReasons = Array.isArray(scoreReasons) ? scoreReasons : [];
  const safeFilteredReasons = Array.isArray(filteredReasons) ? filteredReasons : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-bold text-zinc-950 dark:text-white">
            Why You Received {overallScore}/100 — Point-by-Point Evidence Ledger
          </h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            Each factor below shows exact evidence extracted from your resume, the root-cause scoring reason, and how to capture remaining points.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-pressed={reasonFilter === "all"}
            onClick={() => onChangeFilter("all")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              reasonFilter === "all"
                ? "bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 border border-zinc-950 dark:border-white"
                : "bg-zinc-50 dark:bg-[#16161d] text-zinc-600 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-800 hover:text-zinc-950 dark:hover:text-white"
            }`}
          >
            All ({safeScoreReasons.length})
          </button>
          <button
            type="button"
            aria-pressed={reasonFilter === "critical"}
            onClick={() => onChangeFilter("critical")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              reasonFilter === "critical"
                ? "bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-300 dark:border-rose-700"
                : "bg-zinc-50 dark:bg-[#16161d] text-rose-700 dark:text-rose-400 border border-zinc-200 dark:border-zinc-800 hover:bg-rose-50 dark:hover:bg-rose-950/30"
            }`}
          >
            Critical Deductions ({criticalCount})
          </button>
          <button
            type="button"
            aria-pressed={reasonFilter === "moderate"}
            onClick={() => onChangeFilter("moderate")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              reasonFilter === "moderate"
                ? "bg-purple-50 dark:bg-purple-950/50 text-purple-700 dark:text-purple-300 border border-purple-300 dark:border-purple-700"
                : "bg-zinc-50 dark:bg-[#16161d] text-purple-700 dark:text-purple-400 border border-zinc-200 dark:border-zinc-800 hover:bg-purple-50 dark:hover:bg-purple-950/30"
            }`}
          >
            Optimization Gaps ({moderateCount})
          </button>
          <button
            type="button"
            aria-pressed={reasonFilter === "strong"}
            onClick={() => onChangeFilter("strong")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              reasonFilter === "strong"
                ? "bg-violet-50 dark:bg-violet-950/50 text-violet-700 dark:text-violet-300 border border-violet-300 dark:border-violet-700"
                : "bg-zinc-50 dark:bg-[#16161d] text-violet-700 dark:text-violet-400 border border-zinc-200 dark:border-zinc-800 hover:bg-violet-50 dark:hover:bg-violet-950/30"
            }`}
          >
            Verified Strengths ({strongCount})
          </button>
        </div>
      </div>

      {safeFilteredReasons.length === 0 ? (
        <div className="p-8 text-center bg-zinc-50 dark:bg-[#16161d] border border-zinc-200 dark:border-zinc-800 rounded-xl">
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            No factors match the selected filter. Switch to "All" to inspect all scoring reasons.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {safeFilteredReasons.map((item) => {
            const isExpanded = expandedReasonIds[item.id] !== false;
            const panelId = `score-reason-panel-${item.id}`;
            const badgeStyle =
              item.status === "strong"
                ? "bg-violet-50 dark:bg-violet-950/40 text-violet-700 dark:text-violet-300 border-violet-200 dark:border-violet-800/60"
                : item.status === "moderate"
                ? "bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800/60"
                : "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800/60";

            const IconComponent =
              item.status === "strong"
                ? CheckCircle2
                : item.status === "moderate"
                ? AlertTriangle
                : XCircle;

            return (
              <div
                key={item.id}
                className="bg-zinc-50/70 dark:bg-[#16161d] border border-zinc-200 dark:border-zinc-800 hover:border-violet-300 dark:hover:border-violet-700/60 rounded-xl transition-all overflow-hidden"
              >
                <button
                  type="button"
                  aria-expanded={isExpanded}
                  aria-controls={panelId}
                  onClick={() => onToggleExpand(item.id)}
                  className="w-full text-left p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer select-none"
                >
                  <div className="flex items-start gap-3.5">
                    <div className={`p-2 rounded-lg border mt-0.5 shrink-0 ${badgeStyle}`}>
                      <IconComponent className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                          {item.category}
                        </span>
                        <span aria-hidden="true" className="text-zinc-300 dark:text-zinc-700">
                          ·
                        </span>
                        <h4 className="text-sm font-bold text-zinc-950 dark:text-white">
                          {item.factor}
                        </h4>
                      </div>
                      <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1 line-clamp-1">
                        {item.evidenceFromResume}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 self-end sm:self-center shrink-0">
                    <div className="text-right">
                      <span
                        className={`inline-block font-mono text-xs font-bold px-2.5 py-1 rounded-md border tabular-nums ${badgeStyle}`}
                      >
                        {item.impactDelta >= 0
                          ? `+${item.impactDelta} pts`
                          : `${item.impactDelta} pts`}
                      </span>
                      <div className="text-[11px] font-mono text-zinc-500 mt-0.5 tabular-nums">
                        Factor Score: {item.scoreEarned}/{item.maxScore}
                      </div>
                    </div>
                    {isExpanded ? (
                      <ChevronUp className="w-4 h-4 text-zinc-400" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-zinc-400" />
                    )}
                  </div>
                </button>

                {isExpanded && (
                  <div
                    id={panelId}
                    className="px-4 sm:px-5 pb-5 pt-3 border-t border-zinc-200 dark:border-zinc-800 space-y-3 text-xs"
                  >
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div className="bg-white dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800 rounded-lg p-3">
                        <div className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1">
                          1. Evidence Detected in Resume
                        </div>
                        <p className="text-zinc-800 dark:text-zinc-200 leading-relaxed font-mono text-[11px]">
                          {item.evidenceFromResume}
                        </p>
                      </div>

                      <div className="bg-white dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800 rounded-lg p-3">
                        <div className="text-[10px] font-mono uppercase tracking-wider text-violet-700 dark:text-violet-400 mb-1">
                          2. Why Model Scored This ({item.scoreEarned}/{item.maxScore})
                        </div>
                        <p className="text-zinc-700 dark:text-zinc-300 leading-relaxed">
                          {item.detailedReason}
                        </p>
                      </div>

                      <div className="bg-violet-50/70 dark:bg-violet-950/25 border border-violet-200 dark:border-violet-800/50 rounded-lg p-3">
                        <div className="text-[10px] font-mono uppercase tracking-wider text-purple-700 dark:text-purple-400 mb-1">
                          3. Actionable Fix & Score Lift
                        </div>
                        <p className="text-zinc-800 dark:text-zinc-200 leading-relaxed">
                          {item.howToFix}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
