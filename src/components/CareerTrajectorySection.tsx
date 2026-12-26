import React, { lazy, Suspense } from "react";
import {
  Activity,
  AlertCircle,
  BarChart2,
  Briefcase,
  Eye,
  Info,
  Layers,
  Loader2,
  Search,
  ShieldCheck,
  Target,
  TrendingUp,
  Zap,
} from "lucide-react";
import { GlassCard } from "./ScorecardPrimitives";
import { PanelErrorBoundary } from "./AppErrorBoundary";
import type { AnalysisResult } from "../types";

const D3CareerGraph = lazy(() =>
  import("./D3CareerGraph").then((m) => ({ default: m.D3CareerGraph }))
);

const TrajectoryFallback = () => (
  <div className="h-40 w-full rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/40 flex items-center justify-center">
    <Loader2 className="h-5 w-5 animate-spin text-violet-600 dark:text-violet-400" />
  </div>
);

interface CareerTrajectorySectionProps {
  result: AnalysisResult;
}

export const CareerTrajectorySection: React.FC<CareerTrajectorySectionProps> = ({
  result,
}) => {
  const confidencePct = Math.min(100, Math.max(0, Math.round(result.careerPath?.confidence ?? 0)));
  const keywordDensity = Number.isFinite(result.atsAnalysis?.keywordDensity)
    ? (result.atsAnalysis.keywordDensity as number)
    : 0;

  return (
    <>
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
              <span className="text-zinc-900 dark:text-zinc-200 font-bold">
                {result.foundSkills.slice(0, 3).join(", ") || "key competencies"}
              </span>{" "}
              provides a strong foundation.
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
              Recruiters scan for{" "}
              <span className="text-zinc-900 dark:text-zinc-200 font-bold">
                {result.skillGapReport[0]?.skill || "target terms"}
              </span>
              . Add concrete evidence to recent experience bullets.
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
              Estimated{" "}
              <span className="text-[#4c1d95] dark:text-purple-300 font-bold">
                {confidencePct}%
              </span>{" "}
              fit for this career trajectory.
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
              {keywordDensity > 4 ? "Well Optimized" : "Needs More Exact Terms"}
            </p>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Keyword density is{" "}
              <span className="text-[#4c1d95] dark:text-purple-300 font-bold">
                {keywordDensity.toFixed(1)}%
              </span>
              .
              {result.atsAnalysis?.jobKeywordsFound &&
              result.atsAnalysis.jobKeywordsFound.length > 0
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
            <div
              className={`p-5 rounded-2xl bg-zinc-50 dark:bg-zinc-950/60 border border-purple-500/25 transition-colors duration-150 ${
                !result.globalBenchmarking ? "md:col-span-2" : ""
              }`}
            >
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
            <Suspense fallback={<TrajectoryFallback />}>
              <D3CareerGraph
                currentRole={result.targetRole || "Current Career Stage"}
                topRole={result.careerPath?.topRole || "Target Role"}
                confidence={confidencePct}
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
                  {confidencePct}% Match
                </p>
              </div>
              {result.improvementPlan?.missingSkillsToHighlight &&
                result.improvementPlan.missingSkillsToHighlight.length > 0 && (
                  <div className="mt-3 p-4 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-900/60 text-left">
                    <p className="text-[10px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-widest mb-2 border-b border-zinc-200 dark:border-zinc-800 pb-1">
                      Key Skills to Highlight
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {result.improvementPlan.missingSkillsToHighlight
                        .slice(0, 3)
                        .map((ms, msx) => (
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
    </>
  );
};
