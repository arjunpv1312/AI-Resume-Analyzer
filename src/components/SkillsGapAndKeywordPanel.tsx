import React, { useEffect, useRef, useState } from "react";
import {
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  Search,
  Wand2,
  X,
  XCircle,
} from "lucide-react";
import { GlassCard } from "./ScorecardPrimitives";
import type { AnalysisResult } from "../types";

export interface SkillsGapAndKeywordPanelProps {
  result: AnalysisResult;
  skillSearchQuery: string;
  setSkillSearchQuery: React.Dispatch<React.SetStateAction<string>>;
  skillStatusFilter: "all" | "matched" | "missing";
  setSkillStatusFilter: React.Dispatch<React.SetStateAction<"all" | "matched" | "missing">>;
  onMissingKeywordClick: (keyword: string, e: React.MouseEvent<HTMLElement>) => void;
  onFixInCopilot: (prompt: string) => void;
}

export const SkillsGapAndKeywordPanel: React.FC<SkillsGapAndKeywordPanelProps> = ({
  result,
  skillSearchQuery,
  setSkillSearchQuery,
  skillStatusFilter,
  setSkillStatusFilter,
  onMissingKeywordClick,
  onFixInCopilot,
}) => {
  const [hasCopiedKeywords, setHasCopiedKeywords] = useState(false);
  const [copiedPhraseText, setCopiedPhraseText] = useState<string | null>(null);
  const isMountedRef = useRef(true);
  const kwTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const phraseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (kwTimerRef.current) clearTimeout(kwTimerRef.current);
      if (phraseTimerRef.current) clearTimeout(phraseTimerRef.current);
    };
  }, []);

  const copyMissingKeywordsForDrafting = () => {
    const missing = result?.atsAnalysis?.jobKeywordsMissing;
    if (!Array.isArray(missing) || missing.length === 0) return;
    const keywordsList = missing.map((kw) => `• ${kw}`).join("\n");
    const targetRoleName = result.targetRole || "Target Role";
    const formattedText = `MISSING ATS KEYWORDS FOR ${targetRoleName.toUpperCase()} BULLET DRAFTING:\n\n${keywordsList}\n\nBULLET POINT DRAFTING PROMPT:\n"Draft 3-5 high-impact, quantified resume bullet points for a ${targetRoleName} position that naturally integrate these missing keywords. Focus on leadership metrics, engineering outcomes, and strategic impact."`;

    navigator.clipboard?.writeText?.(formattedText).catch(() => {});
    setHasCopiedKeywords(true);
    if (kwTimerRef.current) clearTimeout(kwTimerRef.current);
    kwTimerRef.current = setTimeout(() => {
      if (isMountedRef.current) setHasCopiedKeywords(false);
    }, 3000);
  };

  const handleCopyPhrase = (phrase: string, e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    navigator.clipboard?.writeText?.(phrase).catch(() => {});
    setCopiedPhraseText(phrase);
    if (phraseTimerRef.current) clearTimeout(phraseTimerRef.current);
    phraseTimerRef.current = setTimeout(() => {
      if (isMountedRef.current) {
        setCopiedPhraseText((cur) => (cur === phrase ? null : cur));
      }
    }, 2000);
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

  const hasKeywordTotals =
    Array.isArray(result.atsAnalysis.jobKeywordsFound) &&
    Array.isArray(result.atsAnalysis.jobKeywordsMissing);
  const foundArr = Array.isArray(result.atsAnalysis.jobKeywordsFound)
    ? result.atsAnalysis.jobKeywordsFound
    : [];
  const missingArr = Array.isArray(result.atsAnalysis.jobKeywordsMissing)
    ? result.atsAnalysis.jobKeywordsMissing
    : [];
  const totalKeywords = hasKeywordTotals ? foundArr.length + missingArr.length : 0;
  const keywordMatchPct =
    totalKeywords > 0 ? Math.round((foundArr.length / totalKeywords) * 100) : 0;

  return (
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
            {hasKeywordTotals && (
              <div className="text-xs font-black font-mono tabular-nums text-[#4c1d95] dark:text-purple-300">
                {keywordMatchPct}% Match
              </div>
            )}
          </div>

          {hasKeywordTotals && (
            <div
              className="h-1.5 w-full bg-zinc-200 dark:bg-zinc-800 rounded-full overflow-hidden mb-5"
              role="progressbar"
              aria-label="Job keyword match percentage"
              aria-valuenow={keywordMatchPct}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className="h-full bg-[#7e22ce] rounded-full transition-all duration-150"
                style={{ width: `${keywordMatchPct}%` }}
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

            {showMatchedSection && Array.isArray(foundArr) && foundArr.length > 0 && (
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

            {showMissingSection && Array.isArray(missingArr) && missingArr.length > 0 && (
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
                              onClick={(e) => handleCopyPhrase(phrase, e)}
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
  );
};
