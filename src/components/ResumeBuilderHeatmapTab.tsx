import React from "react";
import { AlertTriangle, CheckCircle2, Target } from "lucide-react";
import type { SectionStrengthMetric } from "../hooks/useAtsScoreEngine";

export interface ResumeBuilderHeatmapTabProps {
  activeScore: number;
  sectionMetrics: SectionStrengthMetric[];
  jobKeywordsMissing: string[];
  jobKeywordsFound: string[];
  weakPhrasesDetected: string[];
  onAskCopilot: (prompt: string) => void;
}

function clampSectionScore(score: number): number {
  if (!Number.isFinite(score)) return 0;
  return Math.max(0, Math.min(100, Math.round(score)));
}

export const ResumeBuilderHeatmapTab: React.FC<ResumeBuilderHeatmapTabProps> = ({
  activeScore,
  sectionMetrics,
  jobKeywordsMissing,
  jobKeywordsFound,
  weakPhrasesDetected,
  onAskCopilot,
}) => {
  const safeActiveScore = clampSectionScore(activeScore);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Section Strength Grader */}
      <div className="p-5 rounded-2xl bg-white dark:bg-[#111116] border border-zinc-200 dark:border-zinc-800 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 dark:border-zinc-800 pb-3">
          <div>
            <h4 className="text-sm font-bold text-zinc-950 dark:text-white">Section Strength Grader</h4>
            <p className="text-xs text-zinc-600 dark:text-zinc-400">
              Click Fix via Copilot on any section below 85% to get a ready-to-apply upgrade.
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-violet-700 dark:text-violet-400 font-semibold">
            Overall Live Match: {safeActiveScore}%
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {sectionMetrics.map((sec) => {
            const safeScore = clampSectionScore(sec.score);
            const statusColor =
              sec.status === "strong"
                ? "text-violet-700 dark:text-violet-400"
                : sec.status === "moderate"
                ? "text-purple-700 dark:text-purple-400"
                : "text-rose-700 dark:text-rose-400";
            const barColor =
              sec.status === "strong" ? "bg-violet-600" : sec.status === "moderate" ? "bg-purple-500" : "bg-rose-600";
            return (
              <div
                key={sec.id}
                className="p-3.5 rounded-xl bg-zinc-50 dark:bg-[#16161d] border border-zinc-200 dark:border-zinc-800 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-zinc-950 dark:text-white">{sec.label}</span>
                  <span className={`text-xs font-mono font-bold tabular-nums ${statusColor}`}>{safeScore}%</span>
                </div>
                <div
                  className="h-1.5 w-full bg-zinc-200 dark:bg-zinc-800 rounded-full overflow-hidden"
                  role="progressbar"
                  aria-label={`${sec.label} strength`}
                  aria-valuenow={safeScore}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                    style={{ width: `${safeScore}%` }}
                  />
                </div>
                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <p className="text-[11px] text-zinc-600 dark:text-zinc-400">{sec.diagnostic}</p>
                  {safeScore < 90 && (
                    <button
                      type="button"
                      onClick={() =>
                        onAskCopilot(
                          `Fix my "${sec.label}" section (${safeScore}%): ${sec.diagnostic}. Give me a 1-click patch.`,
                        )
                      }
                      className="px-2.5 py-1 rounded-lg bg-violet-50 dark:bg-violet-950/50 hover:bg-violet-600 text-violet-700 dark:text-violet-300 hover:text-white border border-violet-200 dark:border-violet-800 text-[11px] font-semibold shrink-0 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Fix via Copilot
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Missing JD Keywords Action Matrix */}
      <div className="p-5 rounded-2xl bg-white dark:bg-[#111116] border border-zinc-200 dark:border-zinc-800 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 dark:border-zinc-800 pb-3">
          <div>
            <h4 className="text-sm font-bold text-zinc-950 dark:text-white flex items-center gap-2">
              <Target className="w-4 h-4 text-rose-600 dark:text-rose-400" />
              Missing Job Description Keywords ({jobKeywordsMissing.length})
            </h4>
            <p className="text-xs text-zinc-600 dark:text-zinc-400">
              Click any missing term to ask AI Copilot for a 1-click skill or bullet insertion.
            </p>
          </div>
          {jobKeywordsMissing.length > 0 && (
            <button
              type="button"
              onClick={() =>
                onAskCopilot(
                  `Weave these top missing JD keywords into my summary, core skills, and experience bullets cleanly: ${jobKeywordsMissing
                    .slice(0, 5)
                    .join(", ")}`,
                )
              }
              className="px-3 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              Inject Top Missing Keywords
            </button>
          )}
        </div>

        {jobKeywordsMissing.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {jobKeywordsMissing.map((kw) => (
              <button
                key={kw}
                type="button"
                onClick={() =>
                  onAskCopilot(`Give me a short 1-click patch adding the missing keyword "${kw}" naturally into my resume.`)
                }
                className="px-3 py-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/50 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
                title="Click to ask Copilot where to place this keyword"
              >
                <span>+ {kw}</span>
              </button>
            ))}
          </div>
        ) : (
          <div className="p-3 rounded-xl bg-violet-50 dark:bg-violet-950/40 border border-violet-200 dark:border-violet-800 text-xs text-violet-800 dark:text-violet-300 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-violet-600 dark:text-violet-400 shrink-0" />
            <span>All tracked target keywords are now present in your resume!</span>
          </div>
        )}

        {/* Matched Keywords */}
        {jobKeywordsFound.length > 0 && (
          <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 space-y-2">
            <span className="text-xs font-semibold text-violet-700 dark:text-violet-400 block">
              Matched in Resume ({jobKeywordsFound.length})
            </span>
            <div className="flex flex-wrap gap-2 text-xs">
              {jobKeywordsFound.map((kw) => (
                <span
                  key={kw}
                  className="px-2.5 py-1 rounded-lg bg-violet-50 dark:bg-violet-950/40 border border-violet-200 dark:border-violet-800 text-violet-800 dark:text-violet-300 text-[11px] font-medium"
                >
                  {kw}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Weak Verbs Warning */}
        {weakPhrasesDetected.length > 0 && (
          <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>
                Weak passive phrases detected:{" "}
                <strong className="font-mono">{weakPhrasesDetected.join(", ")}</strong>
              </span>
            </div>
            <button
              type="button"
              onClick={() =>
                onAskCopilot(
                  `Replace weak passive phrases (${weakPhrasesDetected.join(
                    ", ",
                  )}) in my experience bullets with executive action verbs and XYZ metrics.`,
                )
              }
              className="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors"
            >
              Fix Weak Verbs
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
