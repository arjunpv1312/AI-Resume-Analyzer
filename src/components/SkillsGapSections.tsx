import React from "react";
import { Check, CheckCircle2, ChevronDown, Copy, Wand2 } from "lucide-react";
import { GlassCard } from "./ScorecardPrimitives";
import type { AnalysisResult } from "../types";

export function formatMissingKeywordsPrompt(
  targetRole: string | undefined,
  missing: string[]
): string {
  const keywordsList = missing.map((kw) => `• ${kw}`).join("\n");
  const targetRoleName = targetRole || "Target Role";
  return `MISSING ATS KEYWORDS FOR ${targetRoleName.toUpperCase()} BULLET DRAFTING:\n\n${keywordsList}\n\nBULLET POINT DRAFTING PROMPT:\n"Draft 3-5 high-impact, quantified resume bullet points for a ${targetRoleName} position that naturally integrate these missing keywords. Focus on leadership metrics, engineering outcomes, and strategic impact."`;
}

export interface MissingSkillsGapCardProps {
  filteredGaps: AnalysisResult["skillGapReport"];
  skillSearchQuery: string;
  onFixInCopilot: (prompt: string) => void;
}

export const MissingSkillsGapCard: React.FC<MissingSkillsGapCardProps> = ({
  filteredGaps,
  skillSearchQuery,
  onFixInCopilot,
}) => {
  const hasQuery = Boolean(skillSearchQuery.trim());

  return (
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
                <CheckCircle2 className="w-3 h-3 shrink-0" /> Add for +
                {gap.importance === "Critical" ? 10 : 5}% estimated fit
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
            {hasQuery
              ? `No missing skills match "${skillSearchQuery}".`
              : "No significant missing skills detected."}
          </p>
        )}
      </div>
    </GlassCard>
  );
};

export interface KeywordPlacementPhrasesSectionProps {
  filteredOptimizations: NonNullable<
    AnalysisResult["atsAnalysis"]["keywordOptimizations"]
  >;
  copiedPhraseText: string | null;
  onCopyPhrase: (phrase: string, e: React.MouseEvent<HTMLButtonElement>) => void;
}

export const KeywordPlacementPhrasesSection: React.FC<
  KeywordPlacementPhrasesSectionProps
> = ({ filteredOptimizations, copiedPhraseText, onCopyPhrase }) => (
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
                  onClick={(e) => onCopyPhrase(phrase, e)}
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
);
