import React, { lazy, Suspense, useState } from "react";
import {
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  Loader2,
  Search,
  Share2,
  Tag,
  Wand2,
  X,
  XCircle,
} from "lucide-react";
import { GlassCard } from "./ScorecardPrimitives";
import { PanelErrorBoundary } from "./AppErrorBoundary";
import { SkillCloud } from "./SkillCloudPanel";
import { SkillYoYGrowthCard } from "./SkillYoYGrowthCard";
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
}) => {
  const [hasCopiedKeywords, setHasCopiedKeywords] = useState(false);
  const [copiedPhraseText, setCopiedPhraseText] = useState<string | null>(null);

  const copyMissingKeywordsForDrafting = () => {
    if (!result?.atsAnalysis?.jobKeywordsMissing?.length) return;
    const keywordsList = result.atsAnalysis.jobKeywordsMissing.map((kw) => `• ${kw}`).join("\n");
    const targetRoleName = result.targetRole || "Target Role";
    const formattedText = `MISSING ATS KEYWORDS FOR ${targetRoleName.toUpperCase()} BULLET DRAFTING:\n\n${keywordsList}\n\nBULLET POINT DRAFTING PROMPT:\n"Draft 3-5 high-impact, quantified resume bullet points for a ${targetRoleName} position that naturally integrate these missing keywords. Focus on leadership metrics, engineering outcomes, and strategic impact."`;

    navigator.clipboard.writeText(formattedText);
    setHasCopiedKeywords(true);
    setTimeout(() => setHasCopiedKeywords(false), 3000);
  };

  const q = skillSearchQuery.trim().toLowerCase();
  const filteredGaps = (result.skillGapReport || []).filter(
    (gap) =>
      !q ||
      gap.skill.toLowerCase().includes(q) ||
      gap.importance.toLowerCase().includes(q),
  );
  const filteredTopKeywords = (result.atsAnalysis.topResumeKeywords || []).filter(
    (kw) => !q || kw.toLowerCase().includes(q),
  );
  const filteredFoundKeywords = (result.atsAnalysis.jobKeywordsFound || []).filter(
    (kw) => !q || kw.toLowerCase().includes(q),
  );
  const filteredMissingKeywords = (result.atsAnalysis.jobKeywordsMissing || []).filter(
    (kw) => !q || kw.toLowerCase().includes(q),
  );
  const filteredOptimizations = (result.atsAnalysis.keywordOptimizations || []).filter(
    (opt) => !q || opt.keyword.toLowerCase().includes(q),
  );
  const showMissingSection =
    skillStatusFilter === "all" || skillStatusFilter === "missing";
  const showMatchedSection =
    skillStatusFilter === "all" || skillStatusFilter === "matched";

  return (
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
                  <span className="text-zinc-950 dark:text-white font-bold">{result.foundSkills.slice(0, 4).join(", ") || "your primary domain"}</span>.
                </div>
                <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 leading-relaxed">
                  <strong className="text-[#7e22ce] dark:text-purple-300 block mb-1">Highest-Value Additions:</strong>
                  Prioritize demonstrating{" "}
                  <span className="text-zinc-950 dark:text-white font-bold">
                    {result.skillGapReport.slice(0, 2).map((g) => g.skill).join(", ") || "top missing terms"}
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

      {/* Keyword Search & Filter Bar + Missing Skills & Keyword Analysis */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-2xl bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800">
          <div className="relative flex-1 max-w-md">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={skillSearchQuery}
              onChange={(e) => setSkillSearchQuery(e.target.value)}
              placeholder="Search matched or missing skills & keywords..."
              aria-label="Filter skills and keywords"
              className="w-full bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl pl-9 pr-8 py-2 text-xs text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:border-[#7e22ce]"
            />
            {skillSearchQuery && (
              <button
                type="button"
                onClick={() => setSkillSearchQuery("")}
                aria-label="Clear skill search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1 p-1 bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl text-xs">
            {(
              [
                { id: "all", label: "All" },
                { id: "matched", label: "Matched" },
                { id: "missing", label: "Missing" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSkillStatusFilter(opt.id)}
                className={`px-3 py-1.5 rounded-lg font-bold transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 ${
                  skillStatusFilter === opt.id
                    ? "bg-[#4c1d95] text-white"
                    : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className={`grid gap-6 ${showMissingSection ? "lg:grid-cols-2" : "grid-cols-1"}`}>
          {showMissingSection && (
            <GlassCard className="border border-zinc-200 dark:border-zinc-800">
              <h3 className="text-xs font-black text-zinc-900 dark:text-white uppercase tracking-widest mb-5">
                Missing Skills & Gap Impact
              </h3>
              <div className="space-y-3">
                {filteredGaps.map((gap, i) => (
                  <div
                    key={`gap-${gap.skill || i}-${i}`}
                    className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800 transition-colors duration-150"
                  >
                    <div className="flex flex-col min-w-0">
                      <span className="text-xs font-black text-zinc-950 dark:text-white uppercase truncate">
                        {gap.skill}
                      </span>
                      <span className="text-[11px] font-semibold text-[#4c1d95] dark:text-purple-300 mt-0.5 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3 shrink-0" /> Add for +{gap.importance === "Critical" ? 10 : 5}% estimated fit
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`text-[10px] font-black px-2 py-1 rounded uppercase ${
                          gap.importance === "Critical"
                            ? "bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30"
                            : "bg-purple-500/15 text-[#4c1d95] dark:text-purple-300 border border-purple-500/30"
                        }`}
                      >
                        {gap.importance}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onFixInCopilot(
                            `Help me naturally add "${gap.skill}" (${gap.importance} priority) into an existing experience or skills section.`
                          )
                        }
                        className="px-2.5 py-1 rounded-lg bg-[#4c1d95] hover:bg-[#7e22ce] text-white text-[10px] font-bold transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1"
                      >
                        <Wand2 className="w-3 h-3" />
                        <span>Fix in Copilot</span>
                      </button>
                    </div>
                  </div>
                ))}
                {filteredGaps.length === 0 && (
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    {q
                      ? `No missing skills match "${skillSearchQuery}".`
                      : "No significant missing skills detected."}
                  </p>
                )}
              </div>
            </GlassCard>
          )}

          <GlassCard className="border border-zinc-200 dark:border-zinc-800">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xs font-black text-zinc-900 dark:text-white uppercase tracking-widest">
                Keyword Analysis
              </h3>
              {result.atsAnalysis.jobKeywordsFound && result.atsAnalysis.jobKeywordsMissing && (
                <div className="text-xs font-black font-mono tabular-nums text-[#4c1d95] dark:text-purple-300">
                  {Math.round(
                    (result.atsAnalysis.jobKeywordsFound.length /
                      (result.atsAnalysis.jobKeywordsFound.length +
                        result.atsAnalysis.jobKeywordsMissing.length)) *
                      100,
                  ) || 0}% Match
                </div>
              )}
            </div>

            {result.atsAnalysis.jobKeywordsFound && result.atsAnalysis.jobKeywordsMissing && (
              <div className="h-1.5 w-full bg-zinc-200 dark:bg-zinc-800 rounded-full overflow-hidden mb-5">
                <div
                  className="h-full bg-[#7e22ce] rounded-full transition-all duration-150"
                  style={{
                    width: `${Math.round((result.atsAnalysis.jobKeywordsFound.length / (result.atsAnalysis.jobKeywordsFound.length + result.atsAnalysis.jobKeywordsMissing.length)) * 100) || 0}%`,
                  }}
                />
              </div>
            )}

            <div className="space-y-5">
              {showMatchedSection && (
                <div>
                  <h4 className="text-[10px] font-black text-zinc-600 dark:text-zinc-400 uppercase tracking-wider mb-2">
                    Top Resume Keywords
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {filteredTopKeywords.slice(0, 12).map((kw, i) => (
                      <span
                        key={`kw-${kw}-${i}`}
                        className="text-[11px] font-bold px-2.5 py-1 bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md text-zinc-800 dark:text-zinc-200"
                      >
                        {kw}
                      </span>
                    ))}
                    {filteredTopKeywords.length === 0 && (
                      <span className="text-xs text-zinc-500 dark:text-zinc-400">
                        No resume keywords match this filter.
                      </span>
                    )}
                  </div>
                </div>
              )}

              {showMatchedSection && result.atsAnalysis.jobKeywordsFound && result.atsAnalysis.jobKeywordsFound.length > 0 && (
                <div>
                  <h4 className="text-[10px] font-black text-[#4c1d95] dark:text-purple-300 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#7e22ce] dark:text-purple-400" /> Matched Job Keywords
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {filteredFoundKeywords.map((kw, i) => (
                      <span
                        key={`jkf-${kw}-${i}`}
                        className="text-[11px] font-bold px-2.5 py-1 bg-purple-500/10 border border-purple-500/30 rounded-md text-[#4c1d95] dark:text-purple-300"
                      >
                        {kw}
                      </span>
                    ))}
                    {filteredFoundKeywords.length === 0 && (
                      <span className="text-xs text-zinc-500 dark:text-zinc-400">
                        No matched keywords match this filter.
                      </span>
                    )}
                  </div>
                </div>
              )}

              {showMissingSection && result.atsAnalysis.jobKeywordsMissing && result.atsAnalysis.jobKeywordsMissing.length > 0 && (
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
                    <h4 className="text-[10px] font-black text-rose-600 dark:text-rose-400 uppercase tracking-wider flex items-center gap-1.5">
                      <XCircle className="h-3.5 w-3.5 text-rose-500" /> Missing Job Keywords
                    </h4>
                    <button
                      type="button"
                      onClick={copyMissingKeywordsForDrafting}
                      className="px-2.5 py-1 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-[10px] font-bold uppercase text-rose-700 dark:text-rose-300 transition-colors duration-150 cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0"
                    >
                      {hasCopiedKeywords ? (
                        <>
                          <Check className="w-3 h-3 text-[#7e22ce] dark:text-purple-400" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Copy for Drafting</span>
                        </>
                      )}
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {filteredMissingKeywords.slice(0, 12).map((kw, i) => (
                      <button
                        type="button"
                        key={`jkm-${kw}-${i}`}
                        onClick={(e) => onMissingKeywordClick(kw, e)}
                        title="Click for exact sentence placement suggestion"
                        className="text-[11px] font-bold px-2.5 py-1 bg-rose-500/10 border border-rose-500/30 rounded-md text-rose-700 dark:text-rose-300 hover:bg-rose-500/20 transition-colors duration-150 cursor-pointer flex items-center gap-1"
                      >
                        <span>{kw}</span>
                        <Wand2 className="w-3 h-3" />
                      </button>
                    ))}
                    {filteredMissingKeywords.length === 0 && (
                      <span className="text-xs text-zinc-500 dark:text-zinc-400">
                        No missing keywords match this filter.
                      </span>
                    )}
                  </div>
                </div>
              )}

              {showMissingSection && filteredOptimizations.length > 0 && (
                <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800">
                  <h4 className="text-[10px] font-black text-[#4c1d95] dark:text-purple-300 uppercase tracking-widest mb-3 flex items-center gap-2">
                    <Wand2 className="h-3.5 w-3.5" /> Keyword Placement Phrases
                  </h4>
                  <div className="space-y-2.5">
                    {filteredOptimizations.map((opt, i) => (
                      <details
                        key={`ko-${opt.keyword}-${i}`}
                        className="group bg-zinc-50 dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800 rounded-xl px-4 py-3 transition-colors duration-150 hover:border-purple-500/40"
                      >
                        <summary className="text-xs font-bold text-zinc-950 dark:text-white flex items-center justify-between cursor-pointer outline-none list-none [&::-webkit-details-marker]:hidden">
                          <div className="flex items-center gap-2">
                            <span className="h-1.5 w-1.5 rounded-full bg-[#7e22ce]" />
                            {opt.keyword}
                          </div>
                          <ChevronDown className="h-3.5 w-3.5 text-zinc-400 transition-transform duration-150 group-open:rotate-180" />
                        </summary>
                        <div className="space-y-2 mt-3">
                          {opt.suggestedPhrases.map((phrase, pIdx) => (
                            <div
                              key={`phrase-${opt.keyword}-${i}-${pIdx}`}
                              className="group/phrase relative p-3 pr-10 rounded-lg bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-xs text-zinc-800 dark:text-zinc-300 leading-relaxed font-mono"
                            >
                              {phrase}
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  navigator.clipboard.writeText(phrase);
                                  setCopiedPhraseText(phrase);
                                  setTimeout(() => {
                                    setCopiedPhraseText((cur) => (cur === phrase ? null : cur));
                                  }, 2000);
                                }}
                                className="absolute top-1/2 -translate-y-1/2 right-3 p-1.5 rounded-md bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 transition-colors duration-150 cursor-pointer text-zinc-600 dark:text-zinc-400"
                                title="Copy suggested phrase"
                              >
                                {copiedPhraseText === phrase ? (
                                  <Check className="h-3 w-3 text-[#7e22ce] dark:text-purple-400" />
                                ) : (
                                  <Copy className="h-3 w-3" />
                                )}
                              </button>
                            </div>
                          ))}
                        </div>
                      </details>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </GlassCard>
        </div>
      </div>
    </div>
  );
};
