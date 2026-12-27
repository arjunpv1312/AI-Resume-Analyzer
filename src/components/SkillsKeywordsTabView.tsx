import React, { lazy, Suspense } from "react";
import { Loader2, Share2, Tag } from "lucide-react";
import { GlassCard } from "./ScorecardPrimitives";
import { PanelErrorBoundary } from "./AppErrorBoundary";
import { SkillCloud } from "./SkillCloudPanel";
import { SkillYoYGrowthCard } from "./SkillYoYGrowthCard";
import { SkillsGapAndKeywordPanel } from "./SkillsGapAndKeywordPanel";
import type { AnalysisResult, SkillYoYGrowthData } from "../types";

const SkillNetworkGraph = lazy(() =>
  import("./SkillNetworkGraph").then((m) => ({ default: m.SkillNetworkGraph }))
);
const SkillGapSeverityChart = lazy(() => import("./SkillGapSeverityChart"));

const LazyPanelFallback = () => (
  <div className="h-40 w-full rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/40 flex items-center justify-center">
    <Loader2 className="h-5 w-5 animate-spin text-violet-600 dark:text-violet-400" />
  </div>
);

interface SkillsKeywordsTabViewProps {
  result: AnalysisResult;
  jobDescription: string;
  skillVisualizationMode: "network" | "cloud";
  setSkillVisualizationMode: React.Dispatch<React.SetStateAction<"network" | "cloud">>;
  skillSearchQuery: string;
  setSkillSearchQuery: React.Dispatch<React.SetStateAction<string>>;
  skillStatusFilter: "all" | "matched" | "missing";
  setSkillStatusFilter: React.Dispatch<React.SetStateAction<"all" | "matched" | "missing">>;
  onMissingSkillClick: (skillName: string) => void;
  onMissingKeywordClick: (keyword: string, e: React.MouseEvent<HTMLElement>) => void;
  onYoYDataLoaded: (yoyData: SkillYoYGrowthData) => void;
  onFixInCopilot: (prompt: string) => void;
}

export const SkillsKeywordsTabView: React.FC<SkillsKeywordsTabViewProps> = ({
  result,
  jobDescription,
  skillVisualizationMode,
  setSkillVisualizationMode,
  skillSearchQuery,
  setSkillSearchQuery,
  skillStatusFilter,
  setSkillStatusFilter,
  onMissingSkillClick,
  onMissingKeywordClick,
  onYoYDataLoaded,
  onFixInCopilot,
}) => (
  <div id="skill-vector-engine" className="space-y-8">
    <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-900/95 border border-zinc-200 dark:border-zinc-800 shadow-sm">
      <div>
        <div className="flex items-center gap-2">
          <Share2 className="w-4 h-4 text-[#7e22ce] dark:text-purple-400 shrink-0" />
          <h3 className="text-xs font-black text-zinc-950 dark:text-white uppercase tracking-[0.2em]">
            Skills Ecosystem & Keyword Alignment
          </h3>
          <span className="px-2 py-0.5 rounded-md bg-purple-500/15 text-[#4c1d95] dark:text-purple-300 border border-purple-500/30 text-[10px] font-bold uppercase">
            {skillVisualizationMode === "network" ? "Network Graph" : "Tag Cloud"}
          </span>
        </div>
        <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1">
          {skillVisualizationMode === "network"
            ? "Interactive network map showing your matched skills and the missing skills needed for this role."
            : "Clear overview of matched capabilities, missing skills, and exact target job keywords."}
        </p>
      </div>

      <div className="flex items-center p-1 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-xs">
        <button
          type="button"
          onClick={() => setSkillVisualizationMode("cloud")}
          className={`px-3.5 py-1.5 rounded-lg font-bold transition-colors duration-150 flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 ${
            skillVisualizationMode === "cloud"
              ? "bg-[#4c1d95] text-white"
              : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white"
          }`}
        >
          <Tag className="w-3.5 h-3.5" />
          <span>Tag Cloud & Severity</span>
        </button>
        <button
          type="button"
          onClick={() => setSkillVisualizationMode("network")}
          className={`px-3.5 py-1.5 rounded-lg font-bold transition-colors duration-150 flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 ${
            skillVisualizationMode === "network"
              ? "bg-[#4c1d95] text-white"
              : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white"
          }`}
        >
          <Share2 className="w-3.5 h-3.5" />
          <span>D3 Force Network</span>
        </button>
      </div>
    </div>

    {skillVisualizationMode === "network" ? (
      <div className="space-y-6">
        <PanelErrorBoundary compact title="D3 Skill Network Graph">
          <Suspense fallback={<LazyPanelFallback />}>
            <SkillNetworkGraph
              foundSkills={result.foundSkills || []}
              missingSkills={(result.skillGapReport || []).map((g) => g.skill)}
              skillGapReport={result.skillGapReport || []}
              onSkillClick={onMissingSkillClick}
              height={540}
            />
          </Suspense>
        </PanelErrorBoundary>

        <div className="grid lg:grid-cols-2 gap-6">
          <GlassCard className="border border-zinc-200 dark:border-zinc-800">
            <div className="mb-4">
              <h4 className="text-xs font-black text-zinc-900 dark:text-white uppercase tracking-widest">
                Skill Gap Priority Severity
              </h4>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                Relative urgency of missing requirements for this role.
              </p>
            </div>
            <Suspense fallback={<LazyPanelFallback />}>
              <SkillGapSeverityChart
                skillGapReport={result.skillGapReport || []}
                heightClassName="h-56"
              />
            </Suspense>
          </GlassCard>

          <GlassCard className="border border-zinc-200 dark:border-zinc-800">
            <div className="mb-4">
              <h4 className="text-xs font-black text-zinc-900 dark:text-white uppercase tracking-widest">
                Network Graph Insights
              </h4>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                Fastest adjacent skills to bridge first.
              </p>
            </div>
            <div className="space-y-3 text-xs">
              <div className="p-3.5 rounded-xl bg-purple-500/10 border border-purple-500/25 text-zinc-700 dark:text-zinc-300 leading-relaxed">
                <strong className="text-[#4c1d95] dark:text-purple-300 block mb-1">Core Skill Anchor:</strong>
                Your profile is strongly anchored around{" "}
                <span className="text-zinc-950 dark:text-white font-bold">
                  {(result.foundSkills || []).slice(0, 4).join(", ") || "your primary domain"}
                </span>.
              </div>
              <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 leading-relaxed">
                <strong className="text-[#7e22ce] dark:text-purple-300 block mb-1">Highest-Value Additions:</strong>
                Prioritize demonstrating{" "}
                <span className="text-zinc-950 dark:text-white font-bold">
                  {(result.skillGapReport || []).slice(0, 2).map((g) => g.skill).join(", ") || "top missing terms"}
                </span>{" "}
                in your recent role bullets for maximum ATS lift.
              </div>
            </div>
          </GlassCard>
        </div>
      </div>
    ) : (
      <div className="grid lg:grid-cols-2 gap-6">
        <GlassCard className="border border-zinc-200 dark:border-zinc-800">
          <div className="mb-4">
            <h3 className="text-xs font-black text-zinc-900 dark:text-white uppercase tracking-widest">
              Skill Landscape Profile
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
              Click any missing skill pill to preview where to add it.
            </p>
          </div>
          <SkillCloud
            found={result.foundSkills}
            missing={result.skillGapReport.map((g) => g.skill)}
            onSkillClick={onMissingSkillClick}
          />
        </GlassCard>

        <GlassCard className="border border-zinc-200 dark:border-zinc-800">
          <div className="mb-4">
            <h3 className="text-xs font-black text-zinc-900 dark:text-white uppercase tracking-widest">
              Skill Gap Analysis
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
              Priority severity of missing role requirements.
            </p>
          </div>
          <Suspense fallback={<LazyPanelFallback />}>
            <SkillGapSeverityChart
              skillGapReport={result.skillGapReport || []}
              heightClassName="h-64"
            />
          </Suspense>
        </GlassCard>
      </div>
    )}

    <PanelErrorBoundary compact fallbackTitle="Core Skill Year-over-Year Growth">
      <SkillYoYGrowthCard
        jobDescription={jobDescription}
        targetRole={result.careerPath?.topRole || result.targetRole || "Target Role"}
        coreSkills={Array.from(
          new Set([
            ...(result.atsAnalysis?.jobKeywordsFound || []),
            ...(result.atsAnalysis?.jobKeywordsMissing || []),
            ...(result.skillGapReport || []).map((g) => g.skill),
            ...(result.atsAnalysis?.topResumeKeywords || []),
            ...(result.foundSkills || []),
          ])
        )
          .filter(Boolean)
          .slice(0, 8)}
        matchedSkills={Array.from(
          new Set([
            ...(result.atsAnalysis?.jobKeywordsFound || []),
            ...(result.foundSkills || []),
          ])
        )}
        initialData={result.skillYoYGrowth}
        onDataLoaded={onYoYDataLoaded}
        onSkillClick={onMissingSkillClick}
      />
    </PanelErrorBoundary>

    <SkillsGapAndKeywordPanel
      result={result}
      skillSearchQuery={skillSearchQuery}
      setSkillSearchQuery={setSkillSearchQuery}
      skillStatusFilter={skillStatusFilter}
      setSkillStatusFilter={setSkillStatusFilter}
      onMissingKeywordClick={onMissingKeywordClick}
      onFixInCopilot={onFixInCopilot}
    />
  </div>
);
