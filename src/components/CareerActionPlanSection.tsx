import React, { useEffect, useRef, useState } from "react";
import {
  Award,
  BrainCircuit,
  Briefcase,
  Check,
  CheckSquare,
  ChevronUp,
  Copy,
  FileText,
  Info,
  Layout,
  Loader2,
  Square,
  TrendingUp,
  Wand2,
} from "lucide-react";
import { GlassCard } from "./ScorecardPrimitives";
import type { AnalysisResult } from "../types";

interface CareerActionPlanSectionProps {
  result: AnalysisResult;
  checkedActionItems: Record<string, boolean>;
  onToggleActionItem: (actionKey: string) => void;
  selectedRecommendation: string | null;
  recommendationDetail: { explanation: string; examples: string[] } | null;
  isGeneratingRecDetail: boolean;
  onExpandRecommendation: (step: string) => void;
  onFixInCopilot: (prompt: string) => void;
}

export const CareerActionPlanSection: React.FC<CareerActionPlanSectionProps> = ({
  result,
  checkedActionItems,
  onToggleActionItem,
  selectedRecommendation,
  recommendationDetail,
  isGeneratingRecDetail,
  onExpandRecommendation,
  onFixInCopilot,
}) => {
  const [copiedExampleText, setCopiedExampleText] = useState<string | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleCopyExample = (example: string) => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(example).catch(() => {});
    }
    setCopiedExampleText(example);
    if (copyTimerRef.current !== null) {
      clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = setTimeout(() => {
      setCopiedExampleText((cur) => (cur === example ? null : cur));
    }, 2000);
  };

  const actionSteps = [
    ...(result.atsAnalysis?.recommendations || []),
    ...(result.suggestions || []),
  ].slice(0, 6);
  const completedCount = actionSteps.filter((_, i) =>
    Boolean(checkedActionItems[`plan-${i}`])
  ).length;

  return (
    <div id="optimization-plan" className="lg:col-span-8">
      <GlassCard className="p-0 overflow-hidden border border-zinc-200 dark:border-zinc-800">
        <div className="p-6 md:p-8 border-b border-zinc-200 dark:border-zinc-800 bg-purple-500/5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-black text-zinc-950 dark:text-white uppercase tracking-widest flex items-center gap-3">
              <TrendingUp className="h-5 w-5 text-[#4c1d95] dark:text-purple-400" />
              Action Plan Checklist
            </h3>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1.5">
              Check off completed edits as you refine your resume for this target role.
            </p>
          </div>
          <div className="px-3 py-1.5 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs font-bold text-[#4c1d95] dark:text-purple-300 tabular-nums shrink-0">
            {completedCount} / {actionSteps.length} done
          </div>
        </div>

        {result.improvementPlan && (
          <div className="p-6 md:p-8 grid md:grid-cols-2 gap-6 bg-zinc-50 dark:bg-zinc-950/40 border-b border-zinc-200 dark:border-zinc-800">
            {result.improvementPlan.resumeHeadlineUpdates &&
              result.improvementPlan.resumeHeadlineUpdates.length > 0 && (
                <div>
                  <h4 className="text-[10px] font-black text-[#4c1d95] dark:text-purple-300 uppercase tracking-widest mb-3 flex items-center gap-2">
                    <Layout className="w-3.5 h-3.5" /> Title Updates
                  </h4>
                  <ul className="space-y-2">
                    {result.improvementPlan.resumeHeadlineUpdates
                      .slice(0, 3)
                      .map((s, i) => (
                        <li
                          key={`upd-headline-${s.slice(0, 15)}-${i}`}
                          className="flex items-start gap-2 text-xs text-zinc-700 dark:text-zinc-300"
                        >
                          <span className="shrink-0 w-1.5 h-1.5 rounded-full bg-[#7e22ce] mt-1.5" />
                          <span>{s}</span>
                        </li>
                      ))}
                  </ul>
                </div>
              )}

            {result.improvementPlan.formattingFixes &&
              result.improvementPlan.formattingFixes.length > 0 && (
                <div>
                  <h4 className="text-[10px] font-black text-rose-600 dark:text-rose-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                    <FileText className="w-3.5 h-3.5" /> Layout Fixes
                  </h4>
                  <ul className="space-y-2">
                    {result.improvementPlan.formattingFixes
                      .slice(0, 3)
                      .map((s, i) => (
                        <li
                          key={`upd-fmt-${s.slice(0, 15)}-${i}`}
                          className="flex items-start gap-2 text-xs text-zinc-700 dark:text-zinc-300"
                        >
                          <span className="shrink-0 w-1.5 h-1.5 rounded-full bg-rose-500 mt-1.5" />
                          <span>{s}</span>
                        </li>
                      ))}
                  </ul>
                </div>
              )}

            {result.improvementPlan.recommendedCertifications &&
              result.improvementPlan.recommendedCertifications.length > 0 && (
                <div>
                  <h4 className="text-[10px] font-black text-[#4c1d95] dark:text-purple-300 uppercase tracking-widest mb-3 flex items-center gap-2">
                    <Award className="w-3.5 h-3.5" /> Target Credentials
                  </h4>
                  <ul className="space-y-2">
                    {result.improvementPlan.recommendedCertifications
                      .slice(0, 3)
                      .map((s, i) => (
                        <li
                          key={`upd-cert-${s.slice(0, 15)}-${i}`}
                          className="flex items-start gap-2 text-xs text-zinc-700 dark:text-zinc-300"
                        >
                          <span className="shrink-0 w-1.5 h-1.5 rounded-full bg-[#4c1d95] mt-1.5" />
                          <span>{s}</span>
                        </li>
                      ))}
                  </ul>
                </div>
              )}

            {result.improvementPlan.projectsToHighlight &&
              result.improvementPlan.projectsToHighlight.length > 0 && (
                <div>
                  <h4 className="text-[10px] font-black text-[#7e22ce] dark:text-purple-300 uppercase tracking-widest mb-3 flex items-center gap-2">
                    <Briefcase className="w-3.5 h-3.5" /> Highlight Experience
                  </h4>
                  <ul className="space-y-2">
                    {result.improvementPlan.projectsToHighlight
                      .slice(0, 3)
                      .map((s, i) => (
                        <li
                          key={`upd-proj-${s.slice(0, 15)}-${i}`}
                          className="flex items-start gap-2 text-xs text-zinc-700 dark:text-zinc-300"
                        >
                          <span className="shrink-0 w-1.5 h-1.5 rounded-full bg-[#7e22ce] mt-1.5" />
                          <span>{s}</span>
                        </li>
                      ))}
                  </ul>
                </div>
              )}
          </div>
        )}

        <div className="p-6 md:p-8 space-y-5">
          <h4 className="text-xs font-black text-zinc-950 dark:text-white uppercase tracking-widest flex items-center gap-2">
            <Wand2 className="h-4 w-4 text-[#7e22ce] dark:text-purple-400" /> AI Content Rewrite Checklist
          </h4>
          {actionSteps.map((step, i) => {
            const actionKey = `plan-${i}`;
            const isDone = Boolean(checkedActionItems[actionKey]);
            const isSelected = selectedRecommendation === step;
            return (
              <div key={`rec-${step.slice(0, 20)}-${i}`} className="space-y-3">
                <div
                  className={`flex gap-4 p-4 md:p-5 rounded-2xl bg-zinc-50 dark:bg-zinc-950/80 border transition-colors duration-150 items-start ${
                    isSelected
                      ? "border-[#7e22ce] bg-purple-500/5"
                      : isDone
                      ? "border-emerald-500/35 bg-emerald-500/5"
                      : "border-zinc-200 dark:border-zinc-800 hover:border-purple-500/40"
                  }`}
                >
                  <button
                    type="button"
                    aria-pressed={isDone}
                    onClick={() => onToggleActionItem(actionKey)}
                    aria-label={isDone ? "Mark action incomplete" : "Mark action complete"}
                    className="mt-0.5 shrink-0 text-[#4c1d95] dark:text-purple-400 hover:text-[#7e22ce] cursor-pointer"
                  >
                    {isDone ? (
                      <CheckSquare className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <Square className="h-5 w-5 text-zinc-400 dark:text-zinc-500" />
                    )}
                  </button>
                  <div className="flex-1 flex flex-col gap-3">
                    <div className="flex items-start justify-between gap-4">
                      <p
                        className={`text-sm leading-relaxed ${
                          isDone
                            ? "line-through text-zinc-500 dark:text-zinc-400"
                            : "text-zinc-800 dark:text-zinc-200"
                        }`}
                      >
                        {step}
                      </p>
                      {isSelected && (
                        <button
                          type="button"
                          aria-expanded={true}
                          aria-label="Collapse example"
                          onClick={() => onExpandRecommendation(step)}
                          className="p-2 rounded-lg bg-zinc-200/70 dark:bg-zinc-800 text-[#4c1d95] dark:text-purple-300 shrink-0 transition-colors duration-150 cursor-pointer"
                        >
                          <ChevronUp className="h-4 w-4" />
                        </button>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {!isSelected && (
                        <button
                          type="button"
                          aria-expanded={false}
                          onClick={() => onExpandRecommendation(step)}
                          className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-[#4c1d95] dark:text-purple-300 bg-purple-500/10 hover:bg-purple-500/20 px-3 py-1.5 rounded-xl transition-colors duration-150 border border-purple-500/25 cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <BrainCircuit className="h-3.5 w-3.5" /> Generate Example
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          onFixInCopilot(
                            `Apply this improvement directly to my resume with a patch: ${step}`
                          )
                        }
                        className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-white bg-[#4c1d95] hover:bg-[#7e22ce] px-3 py-1.5 rounded-xl transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <Wand2 className="h-3 w-3" /> Fix in Copilot
                      </button>
                    </div>
                  </div>
                </div>

                {isSelected && (
                  <div className="p-5 rounded-2xl bg-zinc-100 dark:bg-[#0D0D12] border border-purple-500/25 ml-6 md:ml-12">
                    {isGeneratingRecDetail ? (
                      <div className="flex flex-col items-center justify-center py-5 space-y-3">
                        <Loader2 className="h-5 w-5 text-[#7e22ce] dark:text-purple-400 animate-spin" />
                        <p className="text-xs font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-widest">
                          Generating actionable examples...
                        </p>
                      </div>
                    ) : recommendationDetail ? (
                      <div className="space-y-5">
                        <div>
                          <h4 className="text-[10px] font-black text-[#4c1d95] dark:text-purple-300 uppercase tracking-widest mb-2 flex items-center gap-2">
                            <Info className="h-3.5 w-3.5" /> Context & Rationale
                          </h4>
                          <p className="text-zinc-700 dark:text-zinc-300 text-sm leading-relaxed">
                            {recommendationDetail.explanation}
                          </p>
                        </div>

                        {recommendationDetail.examples &&
                          recommendationDetail.examples.length > 0 && (
                            <div>
                              <h4 className="text-[10px] font-black text-[#4c1d95] dark:text-purple-300 uppercase tracking-widest mb-2.5 flex items-center gap-2">
                                <TrendingUp className="h-3.5 w-3.5" /> Implementation Examples
                              </h4>
                              <div className="space-y-2.5">
                                {recommendationDetail.examples.map((example, eIdx) => (
                                  <div
                                    key={`ex-${selectedRecommendation?.slice(0, 15)}-${eIdx}`}
                                    className="group/ex relative p-3.5 pr-11 rounded-xl bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-xs text-zinc-800 dark:text-zinc-300 leading-relaxed font-mono"
                                  >
                                    {example}
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleCopyExample(example);
                                      }}
                                      aria-label="Copy example to clipboard"
                                      className="absolute top-3 right-3 p-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 transition-colors duration-150 cursor-pointer text-zinc-600 dark:text-zinc-400"
                                      title="Copy to clipboard"
                                    >
                                      {copiedExampleText === example ? (
                                        <Check className="h-3.5 w-3.5 text-[#7e22ce] dark:text-purple-400" />
                                      ) : (
                                        <Copy className="h-3.5 w-3.5" />
                                      )}
                                    </button>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                      </div>
                    ) : (
                      <div className="text-center py-4 text-rose-500 text-xs">
                        Failed to load details. Please try again.
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </GlassCard>
    </div>
  );
};
