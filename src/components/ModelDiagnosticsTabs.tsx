import React from "react";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  XCircle,
} from "lucide-react";
import type { AnalysisResult, ScoreReasonItem } from "../types";
import type { ReasonFilterId } from "../utils/modelCalibrationHelpers";

interface ScoreReasonsLedgerTabProps {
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
            All ({scoreReasons.length})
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

      {filteredReasons.length === 0 ? (
        <div className="p-8 text-center bg-zinc-50 dark:bg-[#16161d] border border-zinc-200 dark:border-zinc-800 rounded-xl">
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            No factors match the selected filter. Switch to "All" to inspect all scoring reasons.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredReasons.map((item) => {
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

interface BulletDiagnosticsTabProps {
  bulletDiagnostics: NonNullable<AnalysisResult["bulletPointAnalysis"]>;
  copiedId: string | null;
  onCopyText: (text: string, id: string) => void;
}

export const BulletDiagnosticsTab: React.FC<BulletDiagnosticsTabProps> = ({
  bulletDiagnostics,
  copiedId,
  onCopyText,
}) => {
  return (
    <div className="space-y-5">
      <div>
        <h3 className="text-base font-bold text-zinc-950 dark:text-white">
          Experience Bullet-Point XYZ Audit & Instant Rewrites
        </h3>
        <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
          Inspects experience lines for Action Verb authority, Quantified Outcomes (%, $, latency, scale), and passive phrase penalties.
        </p>
      </div>

      {bulletDiagnostics.length === 0 ? (
        <div className="p-6 bg-zinc-50 dark:bg-[#16161d] border border-zinc-200 dark:border-zinc-800 rounded-xl text-xs text-zinc-500 dark:text-zinc-400">
          No individual experience bullets were isolated. Ensure your Work Experience section uses standard bullet markers (• or -) on separate lines.
        </div>
      ) : (
        <div className="space-y-4">
          {bulletDiagnostics.map((b, idx) => {
            const scoreColor =
              b.score >= 85
                ? "text-violet-700 dark:text-violet-300 bg-violet-50 dark:bg-violet-950/40 border-violet-200 dark:border-violet-800/60"
                : b.score >= 60
                ? "text-purple-700 dark:text-purple-300 bg-purple-50 dark:bg-purple-950/40 border-purple-200 dark:border-purple-800/60"
                : "text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800/60";

            return (
              <div
                key={idx}
                className="bg-zinc-50/70 dark:bg-[#16161d] border border-zinc-200 dark:border-zinc-800 rounded-xl p-4 sm:p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono text-zinc-500 dark:text-zinc-400">
                      Bullet #{idx + 1}
                    </span>
                    <span
                      className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded border tabular-nums ${scoreColor}`}
                    >
                      Quality: {b.score}/100
                    </span>
                    <span
                      className={`text-[11px] font-medium ${
                        b.hasActionVerb
                          ? "text-violet-700 dark:text-violet-300"
                          : "text-rose-700 dark:text-rose-400"
                      }`}
                    >
                      {b.hasActionVerb ? "✓ Strong Action Verb" : "✗ Missing Power Verb"}
                    </span>
                    <span aria-hidden="true" className="text-zinc-300 dark:text-zinc-700">
                      ·
                    </span>
                    <span
                      className={`text-[11px] font-medium ${
                        b.hasMetric
                          ? "text-violet-700 dark:text-violet-300"
                          : "text-purple-700 dark:text-purple-400"
                      }`}
                    >
                      {b.hasMetric ? "✓ Quantified Metric" : "✗ Unquantified Claim"}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onCopyText(b.suggestedRewrite, `bullet-${idx}`)}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-violet-50 dark:bg-violet-950/50 hover:bg-violet-100 dark:hover:bg-violet-950/80 text-violet-700 dark:text-violet-300 border border-violet-200 dark:border-violet-800/60 text-xs font-semibold transition-all cursor-pointer"
                  >
                    {copiedId === `bullet-${idx}` ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" />
                        Copied Rewrite
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        Copy XYZ Upgrade
                      </>
                    )}
                  </button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 text-xs">
                  <div className="bg-white dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800 rounded-lg p-3">
                    <div className="text-[10px] font-mono uppercase text-zinc-500 dark:text-zinc-400 mb-1">
                      Current Resume Bullet
                    </div>
                    <p className="text-zinc-800 dark:text-zinc-300 leading-relaxed">
                      "{b.original}"
                    </p>
                    <div className="mt-2 pt-2 border-t border-zinc-200 dark:border-zinc-800 text-[11px] text-purple-700 dark:text-purple-300">
                      <span className="font-semibold">Model Diagnosis: </span>
                      {b.issueReason}
                    </div>
                  </div>

                  <div className="bg-violet-50/60 dark:bg-violet-950/25 border border-violet-200 dark:border-violet-800/60 rounded-lg p-3">
                    <div className="text-[10px] font-mono uppercase text-violet-700 dark:text-violet-400 mb-1">
                      Calibrated XYZ High-Impact Rewrite
                    </div>
                    <p className="text-zinc-900 dark:text-violet-100 leading-relaxed font-medium">
                      "{b.suggestedRewrite}"
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

interface BeforeAfterBlueprintsTabProps {
  detailedSuggestions: NonNullable<AnalysisResult["detailedSuggestions"]>;
  copiedId: string | null;
  onCopyText: (text: string, id: string) => void;
}

export const BeforeAfterBlueprintsTab: React.FC<BeforeAfterBlueprintsTabProps> = ({
  detailedSuggestions,
  copiedId,
  onCopyText,
}) => {
  return (
    <div className="space-y-5">
      <div>
        <h3 className="text-base font-bold text-zinc-950 dark:text-white">
          Strategic Score-Lift Blueprints (Root Cause + Before & After)
        </h3>
        <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
          High-leverage structural and content upgrades ranked by their point impact on your overall ATS evaluation.
        </p>
      </div>

      <div className="space-y-4">
        {detailedSuggestions.map((sug, idx) => (
          <div
            key={idx}
            className="bg-zinc-50/70 dark:bg-[#16161d] border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="px-2.5 py-1 rounded-md text-xs font-mono font-bold bg-violet-50 dark:bg-violet-950/50 text-violet-700 dark:text-violet-300 border border-violet-200 dark:border-violet-800/60">
                  {sug.impact}
                </span>
                <span className="text-xs font-mono uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  {sug.category}
                </span>
              </div>
            </div>

            <div>
              <h4 className="text-sm font-bold text-zinc-950 dark:text-white">{sug.title}</h4>
              <p className="text-xs text-zinc-700 dark:text-zinc-300 mt-1 leading-relaxed">
                <span className="text-violet-700 dark:text-violet-400 font-semibold">
                  Root-Cause Reason:{" "}
                </span>
                {sug.reason}
              </p>
            </div>

            {(sug.beforeExample || sug.afterExample) && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                {sug.beforeExample && (
                  <div className="bg-rose-50/70 dark:bg-rose-950/25 border border-rose-200 dark:border-rose-800/50 rounded-lg p-3">
                    <div className="text-[10px] font-mono uppercase text-rose-700 dark:text-rose-400 mb-1">
                      Before (Weak / Penalized Pattern)
                    </div>
                    <p className="text-zinc-700 dark:text-zinc-300 italic">{sug.beforeExample}</p>
                  </div>
                )}
                {sug.afterExample && (
                  <div className="bg-violet-50/70 dark:bg-violet-950/25 border border-violet-200 dark:border-violet-800/50 rounded-lg p-3">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[10px] font-mono uppercase text-violet-700 dark:text-violet-400">
                        After (Calibrated Top-5% Pattern)
                      </span>
                      <button
                        type="button"
                        onClick={() => onCopyText(sug.afterExample!, `sug-${idx}`)}
                        className="text-[11px] text-violet-700 dark:text-violet-300 hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        {copiedId === `sug-${idx}` ? (
                          <>
                            <Check className="w-3 h-3" /> Copied
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" /> Copy
                          </>
                        )}
                      </button>
                    </div>
                    <p className="text-zinc-900 dark:text-violet-100 font-medium">
                      {sug.afterExample}
                    </p>
                  </div>
                )}
              </div>
            )}

            {sug.actionSteps && sug.actionSteps.length > 0 && (
              <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800">
                <div className="text-[10px] font-mono uppercase text-zinc-500 dark:text-zinc-400 mb-2">
                  Implementation Checklist
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {sug.actionSteps.map((step, sIdx) => (
                    <div
                      key={sIdx}
                      className="flex items-start gap-2 bg-white dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800 rounded-lg p-2.5 text-xs text-zinc-700 dark:text-zinc-300"
                    >
                      <ArrowRight className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400 shrink-0 mt-0.5" />
                      <span>{step}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
