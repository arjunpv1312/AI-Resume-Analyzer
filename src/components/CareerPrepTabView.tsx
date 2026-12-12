import React, { lazy, Suspense, useState } from "react";
import {
  Activity,
  AlertCircle,
  Award,
  BarChart2,
  BrainCircuit,
  Briefcase,
  Check,
  CheckSquare,
  ChevronUp,
  Copy,
  Eye,
  FileText,
  Info,
  Layers,
  Layout,
  Loader2,
  Search,
  ShieldCheck,
  Square,
  Target,
  TrendingUp,
  Wand2,
  Zap,
} from "lucide-react";
import { GlassCard } from "./ScorecardPrimitives";
import { PanelErrorBoundary } from "./AppErrorBoundary";
import type { AnalysisResult } from "../types";

const D3CareerGraph = lazy(() =>
  import("./D3CareerGraph").then((m) => ({ default: m.D3CareerGraph }))
);
const ModelTrainingStudio = lazy(() =>
  import("./ModelTrainingStudio").then((m) => ({ default: m.ModelTrainingStudio }))
);

const LazyPanelFallback = () => (
  <div className="h-40 w-full rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/40 flex items-center justify-center">
    <Loader2 className="h-5 w-5 animate-spin text-violet-600 dark:text-violet-400" />
  </div>
);

interface CareerPrepTabViewProps {
  result: AnalysisResult;
  jobDescription: string;
  linkedinUrl: string;
  linkedinData: string;
  checkedActionItems: Record<string, boolean>;
  onToggleActionItem: (actionKey: string) => void;
  selectedRecommendation: string | null;
  recommendationDetail: { explanation: string; examples: string[] } | null;
  isGeneratingRecDetail: boolean;
  onExpandRecommendation: (step: string) => void;
  onFixInCopilot: (prompt: string) => void;
  onAnalysisUpdated: React.Dispatch<React.SetStateAction<AnalysisResult | null>>;
}

export const CareerPrepTabView: React.FC<CareerPrepTabViewProps> = ({
  result,
  jobDescription,
  linkedinUrl,
  linkedinData,
  checkedActionItems,
  onToggleActionItem,
  selectedRecommendation,
  recommendationDetail,
  isGeneratingRecDetail,
  onExpandRecommendation,
  onFixInCopilot,
  onAnalysisUpdated,
}) => {
  const [copiedExampleText, setCopiedExampleText] = useState<string | null>(null);

  const actionSteps = [...result.atsAnalysis.recommendations, ...result.suggestions].slice(0, 6);
  const completedCount = actionSteps.filter((_, i) => Boolean(checkedActionItems[`plan-${i}`])).length;

  return (
    <div className="space-y-8">
      {/* Career Progression Timeline */}
      {result.careerTimeline && result.careerTimeline.length > 0 && (
        <GlassCard className="p-6 md:p-8 border border-zinc-200 dark:border-zinc-800">
          <div className="flex flex-col items-center justify-center space-y-1.5 mb-8">
            <h3 className="text-xs font-black text-zinc-900 dark:text-white uppercase tracking-[0.25em] text-center">
              Career Progression Timeline
            </h3>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400 font-semibold">
              Chronological trajectory extracted from your resume
            </p>
          </div>

          <div className="relative pl-4 md:pl-8 max-w-4xl mx-auto">
            <div className="absolute left-[27px] md:left-[43px] top-2 bottom-2 w-0.5 bg-gradient-to-b from-[#4c1d95] via-[#7e22ce] to-transparent opacity-30"></div>

            <div className="space-y-10">
              {result.careerTimeline.map((item, idx) => (
                <div
                  key={`timeline-${item.role || idx}-${item.company || idx}-${idx}`}
                  className="relative pl-12 md:pl-16"
                >
                  <div className="absolute left-[-5px] md:left-[11px] top-1 h-6 w-6 rounded-full bg-white dark:bg-[#111116] border-2 border-[#7e22ce] flex items-center justify-center shadow-sm z-10">
                    <div className="h-2 w-2 rounded-full bg-[#4c1d95] dark:bg-purple-400"></div>
                  </div>

                  <div className="flex flex-col md:flex-row md:items-baseline md:justify-between mb-1.5 gap-2">
                    <h4 className="text-base md:text-lg font-black text-zinc-950 dark:text-white">
                      {item.role}
                    </h4>
                    <span className="text-xs font-bold text-[#4c1d95] dark:text-purple-300 bg-purple-500/10 px-3 py-1 rounded-md border border-purple-500/25 whitespace-nowrap">
                      {item.duration}
                    </span>
                  </div>

                  <p className="text-sm font-bold text-zinc-600 dark:text-zinc-400 mb-3">
                    {item.company}
                  </p>

                  <ul className="space-y-1.5">
                    {item.highlights.map((highlight, hIdx) => (
                      <li
                        key={`timeline-hl-${idx}-${hIdx}`}
                        className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed font-medium flex items-start gap-2.5"
                      >
                        <span className="text-[#7e22ce] dark:text-purple-400 mt-1">•</span>
                        <span>{highlight}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </GlassCard>
      )}

      {/* Core Strengths & Trajectory Graph */}
      <GlassCard className="p-6 md:p-8 border border-zinc-200 dark:border-zinc-800">
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          <div className="p-5 rounded-2xl bg-zinc-50 dark:bg-zinc-950/60 border border-purple-500/25 transition-colors duration-150">
            <div className="mb-3 flex items-center justify-between">
              <h4 className="text-[10px] font-black text-[#4c1d95] dark:text-purple-300 uppercase tracking-widest flex items-center gap-2">
                <ShieldCheck className="h-4 w-4" /> Core Strength
              </h4>
              <Activity className="h-3.5 w-3.5 text-[#7e22ce] dark:text-purple-400" />
            </div>
            <p className="text-sm text-zinc-950 dark:text-white font-black uppercase mb-2 line-clamp-2">
              Strong {result.foundSkills[0] || "Domain"} Exposure
            </p>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Your experience in{" "}
              <span className="text-zinc-900 dark:text-zinc-200 font-bold">{result.foundSkills.slice(0, 3).join(", ") || "key competencies"}</span> provides a strong foundation.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-zinc-50 dark:bg-zinc-950/60 border border-rose-500/25 transition-colors duration-150">
            <div className="mb-3 flex items-center justify-between">
              <h4 className="text-[10px] font-black text-rose-600 dark:text-rose-400 uppercase tracking-widest flex items-center gap-2">
                <Zap className="h-4 w-4" /> Priority Fix
              </h4>
              <AlertCircle className="h-3.5 w-3.5 text-rose-600 dark:text-rose-400" />
            </div>
            <p className="text-sm text-zinc-950 dark:text-white font-black uppercase mb-2 line-clamp-2">
              Missing {result.skillGapReport[0]?.skill || "Core Keywords"}
            </p>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Recruiters scan for <span className="text-zinc-900 dark:text-zinc-200 font-bold">{result.skillGapReport[0]?.skill || "target terms"}</span>. Add concrete evidence to recent experience bullets.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-zinc-50 dark:bg-zinc-950/60 border border-purple-500/25 transition-colors duration-150">
            <div className="mb-3 flex items-center justify-between">
              <h4 className="text-[10px] font-black text-[#4c1d95] dark:text-purple-300 uppercase tracking-widest flex items-center gap-2">
                <Target className="h-4 w-4" /> Target Role Fit
              </h4>
              <TrendingUp className="h-3.5 w-3.5 text-[#7e22ce] dark:text-purple-400" />
            </div>
            <p className="text-sm text-zinc-950 dark:text-white font-black uppercase mb-2 line-clamp-2">
              {result.careerPath?.topRole || "Target Leadership Role"}
            </p>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Estimated <span className="text-[#4c1d95] dark:text-purple-300 font-bold">{Math.round(result.careerPath?.confidence ?? 0)}%</span> fit for this career trajectory.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200 dark:border-zinc-800 transition-colors duration-150">
            <div className="mb-3 flex items-center justify-between">
              <h4 className="text-[10px] font-black text-[#4c1d95] dark:text-purple-300 uppercase tracking-widest flex items-center gap-2">
                <Layers className="h-4 w-4" /> Keyword Health
              </h4>
              <Search className="h-3.5 w-3.5 text-[#7e22ce] dark:text-purple-400" />
            </div>
            <p className="text-sm text-zinc-950 dark:text-white font-black uppercase mb-2">
              {(result.atsAnalysis?.keywordDensity ?? 0) > 4 ? "Well Optimized" : "Needs More Exact Terms"}
            </p>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Keyword density is <span className="text-[#4c1d95] dark:text-purple-300 font-bold">{(result.atsAnalysis?.keywordDensity ?? 0).toFixed(1)}%</span>.
              {result.atsAnalysis?.jobKeywordsFound && result.atsAnalysis.jobKeywordsFound.length > 0
                ? ` Found ${result.atsAnalysis.jobKeywordsFound.length} core terms.`
                : " Include more target job keywords."}
            </p>
          </div>

          {result.globalBenchmarking && (
            <div className="p-5 rounded-2xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200 dark:border-zinc-800 transition-colors duration-150">
              <div className="mb-3 flex items-center justify-between">
                <h4 className="text-[10px] font-black text-zinc-700 dark:text-zinc-300 uppercase tracking-widest flex items-center gap-2">
                  <Briefcase className="h-4 w-4 text-[#7e22ce] dark:text-purple-400" /> Experience Benchmark
                </h4>
                <BarChart2 className="h-3.5 w-3.5 text-[#7e22ce] dark:text-purple-400" />
              </div>
              <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed line-clamp-3">
                {result.globalBenchmarking}
              </p>
            </div>
          )}

          {result.recruiterSummary && (
            <div className={`p-5 rounded-2xl bg-zinc-50 dark:bg-zinc-950/60 border border-purple-500/25 transition-colors duration-150 ${!result.globalBenchmarking ? "md:col-span-2" : ""}`}>
              <div className="mb-3 flex items-center justify-between">
                <h4 className="text-[10px] font-black text-[#4c1d95] dark:text-purple-300 uppercase tracking-widest flex items-center gap-2">
                  <Eye className="h-4 w-4" /> Stakeholder Impression
                </h4>
                <Info className="h-3.5 w-3.5 text-[#7e22ce] dark:text-purple-400" />
              </div>
              <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
                {result.recruiterSummary}
              </p>
            </div>
          )}
        </div>

        <div className="mt-8 border-t border-zinc-200 dark:border-zinc-800 pt-8 space-y-6">
          <div>
            <h4 className="text-sm font-black text-zinc-950 dark:text-white uppercase tracking-widest flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-[#7e22ce] dark:text-purple-400" /> Career Trajectory & Role Pivots
            </h4>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1">
              Connected progression from past roles to your primary and alternative target paths.
            </p>
          </div>

          <PanelErrorBoundary compact title="D3 Trajectory Graph">
            <Suspense fallback={<LazyPanelFallback />}>
              <D3CareerGraph
                currentRole={result.targetRole || "Current Career Stage"}
                topRole={result.careerPath?.topRole || "Target Role"}
                confidence={result.careerPath?.confidence ?? 0}
                alternatives={result.careerPath?.alternatives || []}
                careerTimeline={result.careerTimeline || []}
                careerTrajectories={result.careerTrajectories}
              />
            </Suspense>
          </PanelErrorBoundary>

          <div className="relative flex flex-col md:flex-row items-stretch justify-between gap-6 py-2">
            <div className="relative z-10 w-full md:w-1/3 flex flex-col">
              <div className="flex-1 p-6 rounded-2xl bg-zinc-50 dark:bg-[#111116] border border-[#7e22ce]/40 flex flex-col items-center justify-center text-center shadow-sm">
                <p className="text-[10px] font-black text-[#4c1d95] dark:text-purple-300 uppercase tracking-widest mb-2 border border-purple-500/35 px-3 py-1 rounded-md bg-purple-500/10">
                  Primary Fit
                </p>
                <p className="text-lg text-zinc-950 dark:text-white font-bold">
                  {result.careerPath.topRole}
                </p>
                <p className="text-sm font-black text-[#4c1d95] dark:text-purple-300 mt-2 bg-purple-500/10 px-3 py-1 rounded-md inline-block">
                  {result.careerPath.confidence}% Match
                </p>
              </div>
              {result.improvementPlan?.missingSkillsToHighlight && result.improvementPlan.missingSkillsToHighlight.length > 0 && (
                <div className="mt-3 p-4 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-900/60 text-left">
                  <p className="text-[10px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-widest mb-2 border-b border-zinc-200 dark:border-zinc-800 pb-1">
                    Key Skills to Highlight
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {result.improvementPlan.missingSkillsToHighlight.slice(0, 3).map((ms, msx) => (
                      <span
                        key={`miss-skill-${ms}-${msx}`}
                        className="text-[10px] font-bold uppercase bg-purple-500/15 text-[#4c1d95] dark:text-purple-300 px-2 py-0.5 rounded"
                      >
                        {ms}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {result.careerPath.alternatives?.slice(0, 2).map((alt, i) => (
              <div
                key={`alt-path-${alt.role || i}-${i}`}
                className="relative z-10 w-full md:w-1/3 flex flex-col"
              >
                <div className="flex-1 p-6 rounded-2xl bg-zinc-50 dark:bg-[#111116] border border-zinc-200 dark:border-zinc-800 flex flex-col items-center justify-center text-center shadow-sm">
                  <p className="text-[10px] font-black uppercase tracking-widest mb-2 border px-3 py-1 rounded-md text-[#4c1d95] dark:text-purple-300 border-purple-500/35 bg-purple-500/10">
                    Possible Pivot
                  </p>
                  <p className="text-lg text-zinc-950 dark:text-white font-bold">
                    {alt.role}
                  </p>
                  <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-3 line-clamp-3 leading-relaxed">
                    {alt.reasoning || `${alt.match}% Match`}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </GlassCard>

      <div className="grid lg:grid-cols-12 gap-8">
        {/* Strategic Optimization Plan & Action Checklist */}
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
                {result.improvementPlan.resumeHeadlineUpdates && result.improvementPlan.resumeHeadlineUpdates.length > 0 && (
                  <div>
                    <h4 className="text-[10px] font-black text-[#4c1d95] dark:text-purple-300 uppercase tracking-widest mb-3 flex items-center gap-2">
                      <Layout className="w-3.5 h-3.5" /> Title Updates
                    </h4>
                    <ul className="space-y-2">
                      {result.improvementPlan.resumeHeadlineUpdates.slice(0, 3).map((s, i) => (
                        <li key={`upd-headline-${s.slice(0, 15)}-${i}`} className="flex items-start gap-2 text-xs text-zinc-700 dark:text-zinc-300">
                          <span className="shrink-0 w-1.5 h-1.5 rounded-full bg-[#7e22ce] mt-1.5" />
                          <span>{s}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {result.improvementPlan.formattingFixes && result.improvementPlan.formattingFixes.length > 0 && (
                  <div>
                    <h4 className="text-[10px] font-black text-rose-600 dark:text-rose-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                      <FileText className="w-3.5 h-3.5" /> Layout Fixes
                    </h4>
                    <ul className="space-y-2">
                      {result.improvementPlan.formattingFixes.slice(0, 3).map((s, i) => (
                        <li key={`upd-fmt-${s.slice(0, 15)}-${i}`} className="flex items-start gap-2 text-xs text-zinc-700 dark:text-zinc-300">
                          <span className="shrink-0 w-1.5 h-1.5 rounded-full bg-rose-500 mt-1.5" />
                          <span>{s}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {result.improvementPlan.recommendedCertifications && result.improvementPlan.recommendedCertifications.length > 0 && (
                  <div>
                    <h4 className="text-[10px] font-black text-[#4c1d95] dark:text-purple-300 uppercase tracking-widest mb-3 flex items-center gap-2">
                      <Award className="w-3.5 h-3.5" /> Target Credentials
                    </h4>
                    <ul className="space-y-2">
                      {result.improvementPlan.recommendedCertifications.slice(0, 3).map((s, i) => (
                        <li key={`upd-cert-${s.slice(0, 15)}-${i}`} className="flex items-start gap-2 text-xs text-zinc-700 dark:text-zinc-300">
                          <span className="shrink-0 w-1.5 h-1.5 rounded-full bg-[#4c1d95] mt-1.5" />
                          <span>{s}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {result.improvementPlan.projectsToHighlight && result.improvementPlan.projectsToHighlight.length > 0 && (
                  <div>
                    <h4 className="text-[10px] font-black text-[#7e22ce] dark:text-purple-300 uppercase tracking-widest mb-3 flex items-center gap-2">
                      <Briefcase className="w-3.5 h-3.5" /> Highlight Experience
                    </h4>
                    <ul className="space-y-2">
                      {result.improvementPlan.projectsToHighlight.slice(0, 3).map((s, i) => (
                        <li key={`upd-proj-${s.slice(0, 15)}-${i}`} className="flex items-start gap-2 text-xs text-zinc-700 dark:text-zinc-300">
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
                return (
                  <div key={`rec-${step.slice(0, 20)}-${i}`} className="space-y-3">
                    <div
                      className={`flex gap-4 p-4 md:p-5 rounded-2xl bg-zinc-50 dark:bg-zinc-950/80 border transition-colors duration-150 items-start ${
                        selectedRecommendation === step
                          ? "border-[#7e22ce] bg-purple-500/5"
                          : isDone
                            ? "border-emerald-500/35 bg-emerald-500/5"
                            : "border-zinc-200 dark:border-zinc-800 hover:border-purple-500/40"
                      }`}
                    >
                      <button
                        type="button"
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
                          {selectedRecommendation === step && (
                            <button
                              type="button"
                              onClick={() => onExpandRecommendation(step)}
                              className="p-2 rounded-lg bg-zinc-200/70 dark:bg-zinc-800 text-[#4c1d95] dark:text-purple-300 shrink-0 transition-colors duration-150 cursor-pointer"
                            >
                              <ChevronUp className="h-4 w-4" />
                            </button>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {selectedRecommendation !== step && (
                            <button
                              type="button"
                              onClick={() => onExpandRecommendation(step)}
                              className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-[#4c1d95] dark:text-purple-300 bg-purple-500/10 hover:bg-purple-500/20 px-3 py-1.5 rounded-xl transition-colors duration-150 border border-purple-500/25 cursor-pointer whitespace-nowrap shrink-0"
                            >
                              <BrainCircuit className="h-3.5 w-3.5" /> Generate Example
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              onFixInCopilot(`Apply this improvement directly to my resume with a patch: ${step}`)
                            }
                            className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-white bg-[#4c1d95] hover:bg-[#7e22ce] px-3 py-1.5 rounded-xl transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0"
                          >
                            <Wand2 className="h-3 w-3" /> Fix in Copilot
                          </button>
                        </div>
                      </div>
                    </div>

                    {selectedRecommendation === step && (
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

                            {recommendationDetail.examples && recommendationDetail.examples.length > 0 && (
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
                                          navigator.clipboard.writeText(example);
                                          setCopiedExampleText(example);
                                          setTimeout(() => {
                                            setCopiedExampleText((cur) => (cur === example ? null : cur));
                                          }, 2000);
                                        }}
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

        {/* Career Sidebar: Expert Summary & Extracted Sections */}
        <div className="lg:col-span-4 space-y-6">
          <GlassCard className="border border-zinc-200 dark:border-zinc-800">
            <h3 className="text-[10px] font-black text-zinc-500 dark:text-zinc-400 uppercase tracking-[0.2em] mb-4">
              Expert Summary
            </h3>
            <p className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed italic border-l-2 border-[#7e22ce]/40 pl-4">
              "{result.summary}"
            </p>
          </GlassCard>

          {result.sectionsDetailed && result.sectionsDetailed.length > 0 && (
            <GlassCard className="border border-zinc-200 dark:border-zinc-800">
              <h3 className="text-[10px] font-black text-zinc-500 dark:text-zinc-400 uppercase tracking-[0.2em] mb-4 flex items-center gap-2">
                <Layers className="h-4 w-4 text-[#7e22ce] dark:text-purple-400" /> Extracted Sections
              </h3>
              <div className="space-y-3">
                {result.sectionsDetailed.map((section, idx) => (
                  <div
                    key={`section-det-${section.sectionName || idx}-${idx}`}
                    className="flex flex-col gap-1.5 p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800 transition-colors duration-150 hover:border-purple-500/35"
                  >
                    <h4 className="text-xs font-black text-zinc-950 dark:text-white uppercase tracking-wider flex items-center gap-2">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#7e22ce]" />
                      {section.sectionName}
                    </h4>
                    <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed border-l border-zinc-200 dark:border-zinc-800 pl-3 ml-0.5 mt-0.5">
                      {section.summary}
                    </p>
                  </div>
                ))}
              </div>
            </GlassCard>
          )}
        </div>
      </div>

      {/* Interview Simulator & Drafts */}
      <div className="grid lg:grid-cols-2 gap-8">
        {result.interviewQuestions && result.interviewQuestions.length > 0 && (
          <GlassCard className="border border-zinc-200 dark:border-zinc-800">
            <h3 className="text-sm font-black text-zinc-950 dark:text-white uppercase tracking-widest flex items-center gap-2 mb-2">
              <BrainCircuit className="h-4 w-4 text-[#7e22ce] dark:text-purple-400" />
              Interview Simulator
            </h3>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400 font-semibold mb-5">
              Likely questions based on your profile and role gaps
            </p>
            <div className="space-y-3">
              {result.interviewQuestions.map((q, idx) => (
                <div
                  key={`iq-${q.slice(0, 20)}-${idx}`}
                  className="p-4 rounded-xl bg-purple-500/5 border border-purple-500/25 text-zinc-800 dark:text-zinc-200 text-sm font-medium space-y-3"
                >
                  <div>
                    <span className="text-[#4c1d95] dark:text-purple-400 font-black mr-2">
                      Q:
                    </span>
                    {q}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onFixInCopilot(
                        `Help me draft a concise, metric-backed STAR interview answer for this question targeting ${result.careerPath?.topRole || result.targetRole || "this role"}: "${q}"`
                      )
                    }
                    className="px-3 py-1.5 rounded-lg bg-white dark:bg-zinc-900 border border-purple-500/30 hover:border-purple-500 text-[#4c1d95] dark:text-purple-300 text-[11px] font-bold transition-colors duration-150 cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    <Wand2 className="w-3 h-3" />
                    <span>Draft STAR Answer</span>
                  </button>
                </div>
              ))}
            </div>
          </GlassCard>
        )}

        <div className="space-y-6">
          {result.resumeRewriteDraft && (
            <GlassCard className="border border-zinc-200 dark:border-zinc-800 border-t-2 border-t-[#7e22ce]">
              <h3 className="text-sm font-black text-zinc-950 dark:text-white uppercase tracking-widest flex items-center gap-2 mb-2">
                <Wand2 className="h-4 w-4 text-[#7e22ce] dark:text-purple-400" />
                Optimized Headline Draft
              </h3>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 font-semibold mb-4">
                Tailored headline rewrite for this role
              </p>
              <div className="relative p-4 pr-11 rounded-xl bg-purple-500/5 border border-purple-500/20">
                <button
                  type="button"
                  onClick={() => navigator.clipboard.writeText(result.resumeRewriteDraft || "")}
                  className="absolute top-2.5 right-2.5 p-2 rounded-lg bg-zinc-200/70 dark:bg-zinc-900 hover:bg-purple-500/20 text-zinc-600 dark:text-zinc-400 hover:text-[#4c1d95] dark:hover:text-purple-300 transition-colors duration-150 cursor-pointer"
                  title="Copy headline draft"
                >
                  <Copy className="h-3.5 w-3.5" />
                </button>
                <p className="text-sm text-zinc-800 dark:text-zinc-200 italic leading-relaxed">
                  "{result.resumeRewriteDraft}"
                </p>
              </div>
            </GlassCard>
          )}

          {result.recruiterSummary && (
            <GlassCard className="border border-zinc-200 dark:border-zinc-800 border-t-2 border-t-[#4c1d95]">
              <h3 className="text-sm font-black text-zinc-950 dark:text-white uppercase tracking-widest flex items-center gap-2 mb-2">
                <Search className="h-4 w-4 text-[#4c1d95] dark:text-purple-400" />
                Recruiter Perspective
              </h3>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 font-semibold mb-4">
                Candid assessment of your overall fit
              </p>
              <p className="text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed">
                {result.recruiterSummary}
              </p>
              {result.globalBenchmarking && (
                <div className="mt-4 pt-4 border-t border-zinc-200 dark:border-zinc-800 flex items-start gap-3">
                  <Award className="h-5 w-5 text-[#7e22ce] dark:text-purple-400 shrink-0 mt-0.5" />
                  <p className="text-xs text-zinc-600 dark:text-zinc-400">
                    <strong className="text-[#4c1d95] dark:text-purple-300">
                      Global Benchmark:
                    </strong>{" "}
                    {result.globalBenchmarking}
                  </p>
                </div>
              )}
            </GlassCard>
          )}
        </div>
      </div>

      {/* Cover Letter Draft */}
      {result.coverLetterDraft && (
        <GlassCard className="border border-zinc-200 dark:border-zinc-800">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
            <div>
              <h3 className="text-sm font-black text-zinc-950 dark:text-white uppercase tracking-widest flex items-center gap-2">
                <FileText className="h-4 w-4 text-[#7e22ce] dark:text-purple-400" />
                Cover Letter Draft
              </h3>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 font-semibold mt-1">
                Starting template mapped to the job description
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigator.clipboard.writeText(result.coverLetterDraft || "")}
              className="px-4 py-2 rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:border-purple-500/40 hover:text-[#4c1d95] dark:hover:text-purple-300 transition-colors duration-150 flex items-center gap-2 text-xs font-bold uppercase tracking-wider cursor-pointer"
            >
              <Copy className="h-3.5 w-3.5" /> Copy to Clipboard
            </button>
          </div>
          <div className="p-6 md:p-8 rounded-2xl bg-zinc-50 dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800 font-serif text-zinc-800 dark:text-zinc-300 leading-loose text-sm whitespace-pre-wrap">
            {result.coverLetterDraft}
          </div>
        </GlassCard>
      )}

      {/* Scoring Calibration & Model Training Studio */}
      <div id="model-training-studio-section">
        <PanelErrorBoundary compact title="Scoring Weight Calibration">
          <Suspense fallback={<LazyPanelFallback />}>
            <ModelTrainingStudio
              result={result}
              resumeText={
                result?.atsMetadata?.rawText ||
                result?.resumeRewriteDraft ||
                result?.summary ||
                ""
              }
              jobDescription={jobDescription}
              linkedinUrl={linkedinUrl}
              linkedinData={linkedinData}
              onAnalysisUpdated={onAnalysisUpdated}
            />
          </Suspense>
        </PanelErrorBoundary>
      </div>
    </div>
  );
};
