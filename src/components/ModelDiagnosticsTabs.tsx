import React from "react";
import {
  ArrowRight,
  Check,
  Copy,
} from "lucide-react";
import type { AnalysisResult } from "../types";

export { ScoreReasonsLedgerTab } from "./ScoreReasonsLedgerTab";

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
