import React from "react";
import { BrainCircuit, ExternalLink, Scale } from "lucide-react";
import { GlassCard } from "./ScorecardPrimitives";
import { toSafeExternalHref } from "../utils/safeUrl";
import type { AnalysisResult } from "../types";

export function clampScorePct(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(100, Math.max(0, Math.round(value)));
}

export interface DisplayScoreReason {
  category: string;
  factor: string;
  impactDelta?: number | string;
  pointsEarned?: number;
  maxPossiblePoints?: number;
  scoreEarned?: number;
  maxScore?: number;
  status?: string;
  evidenceFromResume?: string;
  detailedReason?: string;
  howToFix?: string;
  sourceLabel?: string;
  sourceUrl?: string;
}

export function buildFallbackScoreReasons(result: AnalysisResult): DisplayScoreReason[] {
  const bulletScore = result.atsAnalysis.bulletPointQualityScore || 0;
  return [
    {
      category: "Skills & Role Alignment",
      factor: "Technical & Functional Skill Match",
      impactDelta: `${result.skillsMatch}%`,
      pointsEarned: Math.round(result.skillsMatch * 0.4),
      maxPossiblePoints: 40,
      status: result.skillsMatch >= 80 ? "strong" : result.skillsMatch >= 65 ? "partial" : "missing",
      evidenceFromResume:
        result.foundSkills.length > 0
          ? `Matched ${result.foundSkills.slice(0, 4).join(", ")}`
          : "Limited exact skill matches found.",
      detailedReason:
        "Evaluates how many required competencies from the target mandate appear clearly in your experience and skills sections.",
      howToFix: result.skillGapReport?.[0]?.skill
        ? `Weave "${result.skillGapReport[0].skill}" into relevant experience bullets.`
        : "Keep your skills list focused on role-specific competencies.",
    },
    {
      category: "ATS Structure & Parsing",
      factor: "Recruiting System Readability",
      impactDelta: `${result.atsCompatibility}%`,
      pointsEarned: Math.round(result.atsCompatibility * 0.35),
      maxPossiblePoints: 35,
      status: result.atsCompatibility >= 80 ? "strong" : result.atsCompatibility >= 65 ? "partial" : "missing",
      evidenceFromResume: `Formatting score ${result.atsAnalysis.formattingScore}% with ${result.atsAnalysis.keywordDensity}% keyword density.`,
      detailedReason:
        "Measures clean section headings, standard chronological flow, and reliable text extraction without parser blockers.",
      howToFix:
        "Use standard section headers (Summary, Experience, Skills, Education) and single-column clean layouts.",
    },
    {
      category: "Achievement Impact",
      factor: "Quantified Outcomes & Action Verbs",
      impactDelta: `${bulletScore}%`,
      pointsEarned: Math.round(bulletScore * 0.25),
      maxPossiblePoints: 25,
      status: bulletScore >= 80 ? "strong" : bulletScore >= 65 ? "partial" : "missing",
      evidenceFromResume: "Evaluated bullet statements for concrete %, $, scale, and leadership ownership.",
      detailedReason:
        "Recruiters and ATS filters prioritize measurable business impact over generic job descriptions.",
      howToFix:
        "Add specific metrics (e.g., revenue growth %, latency cut, or team scale) to recent role bullets.",
    },
  ];
}

interface ScorecardReasoningLedgerProps {
  result: AnalysisResult;
  onCalibrateWeights: () => void;
  onOpenResumeBuilder: () => void;
}

export const ScorecardReasoningLedger: React.FC<ScorecardReasoningLedgerProps> = ({
  result,
  onCalibrateWeights,
  onOpenResumeBuilder,
}) => {
  const reasons: DisplayScoreReason[] =
    result.scoreReasons && result.scoreReasons.length > 0
      ? result.scoreReasons
      : buildFallbackScoreReasons(result);

  return (
    <div id="why-this-score-section">
      <GlassCard className="p-6 md:p-8 border border-zinc-200 dark:border-zinc-800">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h3 className="text-base font-black text-zinc-950 dark:text-white uppercase tracking-wider flex items-center gap-2">
              <BrainCircuit className="w-5 h-5 text-[#7e22ce] dark:text-purple-400" />
              Why You Got This Score
            </h3>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1">
              A plain-English breakdown of each factor behind your {result.overallScore}% overall fit—no hidden math.
            </p>
          </div>
          <button
            type="button"
            onClick={onCalibrateWeights}
            className="px-3.5 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-xs font-bold text-zinc-800 dark:text-zinc-200 transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0"
          >
            Calibrate Scoring Weights
          </button>
        </div>

        <div className="space-y-4">
          {reasons.map((reason, idx) => {
            const st = String(reason.status || "").toLowerCase();
            const isStrong = st === "strong" || st === "positive";
            const isMissing = st === "missing" || st === "negative" || st === "critical";
            return (
              <div
                key={`reason-${reason.factor || idx}-${idx}`}
                className="p-4 md:p-5 rounded-2xl bg-zinc-50 dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="text-[10px] font-black uppercase tracking-widest text-purple-800 dark:text-purple-300 bg-purple-500/10 border border-purple-500/25 px-2 py-0.5 rounded">
                      {reason.category}
                    </span>
                    <h4 className="text-sm font-bold text-zinc-950 dark:text-white">
                      {reason.factor}
                    </h4>
                  </div>
                  <div className="flex items-center gap-2">
                    {reason.pointsEarned !== undefined && reason.maxPossiblePoints !== undefined && (
                      <span className="text-xs font-mono font-bold tabular-nums text-zinc-700 dark:text-zinc-300">
                        {reason.pointsEarned} / {reason.maxPossiblePoints} pts
                      </span>
                    )}
                    <span
                      className={`text-[10px] font-black uppercase px-2 py-0.5 rounded ${
                        isStrong
                          ? "bg-purple-500/15 text-purple-800 dark:text-purple-300 border border-purple-500/30"
                          : isMissing
                            ? "bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30"
                            : "bg-zinc-200 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border border-zinc-300 dark:border-zinc-700"
                      }`}
                    >
                      {isStrong ? "Strong" : isMissing ? "Missing" : "Partial"}
                    </span>
                  </div>
                </div>

                <p className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed">
                  {reason.detailedReason}
                </p>

                {reason.evidenceFromResume && (
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    <strong className="text-zinc-700 dark:text-zinc-300">Observed:</strong> {reason.evidenceFromResume}
                  </p>
                )}

                {reason.sourceLabel && (
                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                      Source:
                    </span>
                    {(() => {
                      const safeHref = toSafeExternalHref(reason.sourceUrl);
                      return safeHref ? (
                        <a
                          href={safeHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-violet-700 dark:text-violet-300 hover:underline"
                        >
                          <span>{reason.sourceLabel}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      ) : (
                        <span className="text-[11px] font-medium text-zinc-600 dark:text-zinc-300">
                          {reason.sourceLabel}
                        </span>
                      );
                    })()}
                  </div>
                )}

                {!isStrong && reason.howToFix && (
                  <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[11px] text-[#4c1d95] dark:text-purple-300 font-medium">
                      <strong>How to improve:</strong> {reason.howToFix}
                    </p>
                    <button
                      type="button"
                      onClick={onOpenResumeBuilder}
                      className="text-[11px] font-bold text-white bg-[#4c1d95] hover:bg-[#7e22ce] px-3 py-1 rounded-lg transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Fix in Builder
                    </button>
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

interface ScorecardFairnessAuditPanelProps {
  result: AnalysisResult;
}

export const ScorecardFairnessAuditPanel: React.FC<ScorecardFairnessAuditPanelProps> = ({
  result,
}) => {
  if (
    !result.fairnessAudit &&
    !(result.groundingSources && result.groundingSources.length > 0) &&
    !result.githubVerification
  ) {
    return null;
  }

  return (
    <GlassCard className="p-6 md:p-7 border border-zinc-200 dark:border-zinc-800 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-violet-500/10 border border-violet-500/25 flex items-center justify-center text-violet-700 dark:text-violet-400">
            <Scale className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-black text-zinc-950 dark:text-white tracking-tight">
              Multi-Source Grounding & Fairness Audit
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Live 2026 benchmarks, optional link checks, and bias-neutralized rubric transparency
            </p>
          </div>
        </div>
        {result.fairnessAudit && (
          <span className="px-2.5 py-1 rounded-lg bg-violet-500/10 border border-violet-500/30 text-[11px] font-bold text-violet-800 dark:text-violet-300">
            {result.fairnessAudit.groundingStatus === "live_search"
              ? "Live 2026 Grounded"
              : "Bias Safeguards Active"}
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Fairness Neutralization */}
        <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800 space-y-2">
          <div className="text-[10px] font-black uppercase tracking-widest text-violet-700 dark:text-violet-400">
            Fairness Safeguards
          </div>
          <p className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed">
            {result.fairnessAudit?.modelDisclosure ||
              "Demographic indicators, graduation-year age proxies, school prestige, and omitted optional profiles are excluded from scoring."}
          </p>
          {result.fairnessAudit?.biasProtectionsApplied &&
            result.fairnessAudit.biasProtectionsApplied.length > 0 && (
              <div className="flex flex-wrap gap-1 pt-1">
                {result.fairnessAudit.biasProtectionsApplied.map((attr, idx) => (
                  <span
                    key={`fair-attr-${idx}`}
                    className="px-2 py-0.5 rounded bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-[10px] text-zinc-600 dark:text-zinc-400"
                  >
                    {attr}
                  </span>
                ))}
              </div>
            )}
          {result.fairnessAudit?.optionalSourcesExcludedWithoutPenalty &&
            result.fairnessAudit.optionalSourcesExcludedWithoutPenalty.length > 0 && (
              <p className="text-[10px] text-zinc-500 dark:text-zinc-400 pt-1">
                Excluded without penalty: {result.fairnessAudit.optionalSourcesExcludedWithoutPenalty.join(", ")}
              </p>
            )}
        </div>

        {/* Live 2026 Web Search Grounding Citations */}
        <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-black uppercase tracking-widest text-violet-700 dark:text-violet-400">
              2026 Market Citations
            </span>
            <span className="text-[10px] font-mono text-zinc-500 dark:text-zinc-400 tabular-nums">
              {(result.groundingSources || []).length} source(s)
            </span>
          </div>
          {result.groundingSources && result.groundingSources.length > 0 ? (
            <ul className="space-y-1.5">
              {result.groundingSources.slice(0, 4).map((src, sIdx) => (
                <li key={`ground-src-${sIdx}`} className="text-xs">
                  {(() => {
                    const safeHref = toSafeExternalHref(src.url);
                    return safeHref ? (
                      <a
                        href={safeHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-between gap-2 text-violet-700 dark:text-violet-300 hover:underline font-medium"
                      >
                        <span className="truncate">{src.title}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    ) : (
                      <span className="text-zinc-700 dark:text-zinc-300 font-medium block truncate">
                        {src.title}
                      </span>
                    );
                  })()}
                  {src.snippet && (
                    <span className="text-[10px] text-zinc-500 dark:text-zinc-400 block truncate">
                      {src.snippet}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Evaluated against verified deterministic ATS rubric & role skills matrix.
            </p>
          )}
        </div>

        {/* Optional GitHub / Portfolio Proof Check */}
        <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-black uppercase tracking-widest text-violet-700 dark:text-violet-400">
              Portfolio / GitHub Proof
            </span>
            <span className="text-[10px] font-bold text-zinc-500 dark:text-zinc-400">
              {result.githubVerification?.status === "verified" ? "Verified" : "Optional"}
            </span>
          </div>
          <p className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed">
            {result.githubVerification?.summary ||
              "No GitHub or portfolio URL attached — strictly excluded from scoring with zero penalty."}
          </p>
          {result.githubVerification?.topLanguages &&
            result.githubVerification.topLanguages.length > 0 && (
              <div className="flex flex-wrap gap-1 pt-1">
                {result.githubVerification.topLanguages.map((lang, idx) => (
                  <span
                    key={`gh-lang-${idx}`}
                    className="px-2 py-0.5 rounded bg-violet-500/10 border border-violet-500/25 text-[10px] font-semibold text-violet-800 dark:text-violet-300"
                  >
                    {lang}
                  </span>
                ))}
              </div>
            )}
        </div>
      </div>
    </GlassCard>
  );
};
