import React, { lazy, Suspense } from "react";
import {
  AlertCircle,
  ArrowRight,
  BrainCircuit,
  Briefcase,
  CheckCircle2,
  Download,
  Edit2,
  ExternalLink,
  Eye,
  FileSpreadsheet,
  Loader2,
  Printer,
  Scale,
  Share2,
  ShieldCheck,
  TrendingUp,
  XCircle,
} from "lucide-react";
import { GlassCard, ScoringCircle } from "./ScorecardPrimitives";
import { VerifiedTrustBadgeCard } from "./VerifiedTrustBadgeCard";
import { toSafeExternalHref } from "../utils/safeUrl";
import type { AnalysisResult } from "../types";

const LinkedInConnectionNetwork = lazy(() =>
  import("./LinkedInConnectionNetwork").then((m) => ({
    default: m.LinkedInConnectionNetwork,
  }))
);

const LazyPanelFallback = () => (
  <div className="h-40 w-full rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/40 flex items-center justify-center">
    <Loader2 className="h-5 w-5 animate-spin text-violet-600 dark:text-violet-400" />
  </div>
);

interface ScorecardTabViewProps {
  result: AnalysisResult;
  file: File | null;
  isExecutiveMode: boolean;
  hasLinkedInConnected: boolean;
  linkedinUrl: string;
  linkedInTrustScore: number | null;
  linkedInTrustReport: any | null;
  isVerifyingLinkedInTrust: boolean;
  linkedInSubView: "network" | "trust";
  setLinkedInSubView: React.Dispatch<React.SetStateAction<"network" | "trust">>;
  isDownloadingNetworkDossier: boolean;
  networkDossierSuccess: boolean;
  onOpenPdfPreview: () => void;
  onPrintFullReport: () => void;
  onExportExcel: () => void;
  onOpenResumeBuilder: () => void;
  onCalibrateWeights: () => void;
  onOpenConnectLinkedInModal: () => void;
  onOpenLinkedInVerificationModal: () => void;
  onOpenShareTrustScore: () => void;
  onOpenWalkthrough: () => void;
  onVerifyLinkedInTrust: (customUrl?: string, customData?: string) => void;
  onDownloadNetworkDossier: () => void;
}

export const ScorecardTabView: React.FC<ScorecardTabViewProps> = ({
  result,
  file,
  isExecutiveMode,
  hasLinkedInConnected,
  linkedinUrl,
  linkedInTrustScore,
  linkedInTrustReport,
  isVerifyingLinkedInTrust,
  linkedInSubView,
  setLinkedInSubView,
  isDownloadingNetworkDossier,
  networkDossierSuccess,
  onOpenPdfPreview,
  onPrintFullReport,
  onExportExcel,
  onOpenResumeBuilder,
  onCalibrateWeights,
  onOpenConnectLinkedInModal,
  onOpenLinkedInVerificationModal,
  onOpenShareTrustScore,
  onOpenWalkthrough,
  onVerifyLinkedInTrust,
  onDownloadNetworkDossier,
}) => {
  return (
    <div className="space-y-8">
      {/* Executive Summary */}
      <div id="executive-summary">
        <GlassCard className="p-6 md:p-8 border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111116]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div className="flex items-center gap-4">
              <div className="h-11 w-11 rounded-xl bg-purple-700/10 flex items-center justify-center border border-purple-700/25 shrink-0">
                <Briefcase className="h-5 w-5 text-[#4c1d95] dark:text-purple-400" />
              </div>
              <div>
                <h2 className="text-xl font-black text-zinc-950 dark:text-white font-display uppercase tracking-wider">Executive Summary</h2>
                <p className="text-purple-800 dark:text-purple-400 text-xs font-bold uppercase tracking-widest">Plain-English Hiring Fit Brief</p>
              </div>
            </div>
            <div className="flex items-center gap-2 self-start sm:self-auto">
              <button
                onClick={onOpenPdfPreview}
                className="px-4 py-2 rounded-xl bg-[#4c1d95] hover:bg-[#7e22ce] text-white font-bold text-xs uppercase tracking-wider transition-colors duration-150 flex items-center gap-2 shadow-sm cursor-pointer whitespace-nowrap shrink-0"
                title="Preview and toggle sections to include in PDF report"
              >
                <Eye className="w-4 h-4" /> PDF Preview
              </button>
              <button
                onClick={onPrintFullReport}
                className="px-4 py-2 rounded-xl bg-zinc-950 dark:bg-white hover:bg-zinc-800 dark:hover:bg-zinc-200 text-white dark:text-zinc-950 font-bold text-xs uppercase tracking-wider transition-colors duration-150 flex items-center gap-2 shadow-sm cursor-pointer whitespace-nowrap shrink-0"
              >
                <Printer className="w-4 h-4" /> Direct Print
              </button>
            </div>
          </div>

          <div className="space-y-6">
            <div className="bg-zinc-50 dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800 p-5 rounded-2xl">
              <h3 className="text-xs font-black text-zinc-950 dark:text-white uppercase tracking-widest mb-2.5 flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-[#7e22ce] dark:text-purple-400" /> Bottom Line Assessment
              </h3>
              <p className="text-zinc-700 dark:text-zinc-300 leading-relaxed text-sm">
                {result.executiveSummary || `Based on an overall match of ${result.overallScore}%, this resume demonstrates ${result.skillsMatch}% skill alignment for the ${result.careerPath.topRole} role.`}
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-5">
              <div className="bg-zinc-50 dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800 p-5 rounded-2xl">
                <h3 className="text-xs font-black text-zinc-950 dark:text-white uppercase tracking-widest mb-3 flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-[#7e22ce] dark:text-purple-400" /> Top Strengths
                </h3>
                <ul className="space-y-2.5">
                  {result.foundSkills.slice(0, 3).map((skill, idx) => (
                    <li key={`found-str-${skill || idx}-${idx}`} className="flex items-center gap-2.5">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#7e22ce] dark:text-purple-400 shrink-0" />
                      <span className="text-xs font-medium text-zinc-800 dark:text-zinc-200">{skill}</span>
                    </li>
                  ))}
                  {result.foundSkills.length === 0 && (
                    <li className="text-xs text-zinc-500 italic">No critical matching skills identified.</li>
                  )}
                </ul>
              </div>

              <div className="bg-zinc-50 dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800 p-5 rounded-2xl">
                <h3 className="text-xs font-black text-zinc-950 dark:text-white uppercase tracking-widest mb-3 flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 text-rose-600 dark:text-rose-400" /> Key Gaps to Address
                </h3>
                <ul className="space-y-2.5">
                  {(result.missingSkills || result.skillGapReport?.map(s => s.skill) || []).slice(0, 3).map((skill, idx) => (
                    <li key={`crit-gap-${skill || idx}-${idx}`} className="flex items-center gap-2.5">
                      <XCircle className="h-3.5 w-3.5 text-rose-600 dark:text-rose-400 shrink-0" />
                      <span className="text-xs font-medium text-zinc-800 dark:text-zinc-200">{skill}</span>
                    </li>
                  ))}
                  {(!result.missingSkills?.length && !result.skillGapReport?.length) && (
                    <li className="text-xs text-zinc-500 italic">No critical missing skills identified.</li>
                  )}
                </ul>
              </div>
            </div>
          </div>
        </GlassCard>
      </div>

      {!isExecutiveMode && (
        <>
          {/* 4 Core Static Score Gauges + Compact Sub-Metrics */}
          <div id="scoring-infrastructure" className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              <GlassCard className="flex flex-col items-center justify-center p-6 border border-zinc-200 dark:border-zinc-800">
                <h3 className="text-xs font-black text-zinc-950 dark:text-white uppercase tracking-widest mb-3 text-center">
                  Overall Match
                </h3>
                <ScoringCircle
                  score={result.overallScore}
                  label=""
                  color="#4c1d95"
                  delay={0}
                  subtitle="Combines skill overlap, ATS readability, and measurable achievement quality."
                />
              </GlassCard>

              <GlassCard className="flex flex-col items-center justify-center p-6 border border-zinc-200 dark:border-zinc-800">
                <h3 className="text-xs font-black text-zinc-950 dark:text-white uppercase tracking-widest mb-3 text-center">
                  ATS Compatibility
                </h3>
                <ScoringCircle
                  score={result.atsCompatibility}
                  label=""
                  color="#7e22ce"
                  delay={60}
                  subtitle="How cleanly recruiting software extracts your headings, dates, and experience."
                />
              </GlassCard>

              <GlassCard className="flex flex-col items-center justify-center p-6 border border-zinc-200 dark:border-zinc-800">
                <h3 className="text-xs font-black text-zinc-950 dark:text-white uppercase tracking-widest mb-3 text-center">
                  Skills Match
                </h3>
                <ScoringCircle
                  score={result.skillsMatch}
                  label=""
                  color="#4c1d95"
                  delay={120}
                  subtitle="Direct alignment between your documented skills and target job keywords."
                />
              </GlassCard>

              <GlassCard className="flex flex-col items-center justify-center p-6 border border-zinc-200 dark:border-zinc-800">
                <h3 className="text-xs font-black text-zinc-950 dark:text-white uppercase tracking-widest mb-3 text-center">
                  Formatting & Impact
                </h3>
                <ScoringCircle
                  score={
                    result.formattingHealthScore ||
                    result.atsAnalysis.formattingScore ||
                    0
                  }
                  label=""
                  color="#7e22ce"
                  delay={180}
                  subtitle="Layout hierarchy, readability, and quantified impact in your bullet points."
                />
              </GlassCard>
            </div>

            {/* 4 Compact Static Sub-Metric Bars */}
            <GlassCard className="p-6 border border-zinc-200 dark:border-zinc-800">
              <div className="flex items-center justify-between mb-5">
                <h3 className="text-xs font-black text-zinc-600 dark:text-zinc-400 uppercase tracking-widest">
                  Core Scoring Signals
                </h3>
                <span className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
                  Instant Snapshot
                </span>
              </div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {[
                  {
                    label: "Skills Overlap",
                    score: result.skillsMatch,
                    color: "#4c1d95",
                    desc: "Required skills found",
                  },
                  {
                    label: "Keyword Density",
                    score: result.atsAnalysis.keywordDensity,
                    color: "#7e22ce",
                    desc: "Target role terms",
                  },
                  {
                    label: "Formatting Health",
                    score: result.atsAnalysis.formattingScore,
                    color: "#4c1d95",
                    desc: "Parser readability",
                  },
                  {
                    label: "Bullet Impact",
                    score: result.atsAnalysis.bulletPointQualityScore || 0,
                    color: "#7e22ce",
                    desc: "Metrics & outcomes",
                  },
                ].map((m, i) => (
                  <div key={`submetric-${m.label}-${i}`} className="space-y-2">
                    <div className="flex justify-between items-baseline">
                      <div>
                        <span className="text-[11px] font-black text-zinc-900 dark:text-white uppercase tracking-wider block">
                          {m.label}
                        </span>
                        <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                          {m.desc}
                        </span>
                      </div>
                      <span className="text-xl font-black font-mono tabular-nums text-zinc-950 dark:text-white">
                        {m.score}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-zinc-200 dark:bg-zinc-800 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-150"
                        style={{
                          width: `${Math.min(100, Math.max(0, m.score))}%`,
                          backgroundColor: m.color,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </GlassCard>
          </div>

          {/* Why You Got This Score (Plain-English Ledger) */}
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
                {(result.scoreReasons && result.scoreReasons.length > 0
                  ? result.scoreReasons
                  : [
                      {
                        category: "Skills & Role Alignment",
                        factor: "Technical & Functional Skill Match",
                        impactDelta: `${result.skillsMatch}%`,
                        pointsEarned: Math.round(result.skillsMatch * 0.4),
                        maxPossiblePoints: 40,
                        status: result.skillsMatch >= 80 ? "strong" : result.skillsMatch >= 65 ? "partial" : "missing",
                        evidenceFromResume: result.foundSkills.length > 0 ? `Matched ${result.foundSkills.slice(0, 4).join(", ")}` : "Limited exact skill matches found.",
                        detailedReason: "Evaluates how many required competencies from the target mandate appear clearly in your experience and skills sections.",
                        howToFix: result.skillGapReport?.[0]?.skill ? `Weave "${result.skillGapReport[0].skill}" into relevant experience bullets.` : "Keep your skills list focused on role-specific competencies."
                      },
                      {
                        category: "ATS Structure & Parsing",
                        factor: "Recruiting System Readability",
                        impactDelta: `${result.atsCompatibility}%`,
                        pointsEarned: Math.round(result.atsCompatibility * 0.35),
                        maxPossiblePoints: 35,
                        status: result.atsCompatibility >= 80 ? "strong" : result.atsCompatibility >= 65 ? "partial" : "missing",
                        evidenceFromResume: `Formatting score ${result.atsAnalysis.formattingScore}% with ${result.atsAnalysis.keywordDensity}% keyword density.`,
                        detailedReason: "Measures clean section headings, standard chronological flow, and reliable text extraction without parser blockers.",
                        howToFix: "Use standard section headers (Summary, Experience, Skills, Education) and single-column clean layouts."
                      },
                      {
                        category: "Achievement Impact",
                        factor: "Quantified Outcomes & Action Verbs",
                        impactDelta: `${result.atsAnalysis.bulletPointQualityScore || 0}%`,
                        pointsEarned: Math.round((result.atsAnalysis.bulletPointQualityScore || 0) * 0.25),
                        maxPossiblePoints: 25,
                        status: (result.atsAnalysis.bulletPointQualityScore || 0) >= 80 ? "strong" : (result.atsAnalysis.bulletPointQualityScore || 0) >= 65 ? "partial" : "missing",
                        evidenceFromResume: "Evaluated bullet statements for concrete %, $, scale, and leadership ownership.",
                        detailedReason: "Recruiters and ATS filters prioritize measurable business impact over generic job descriptions.",
                        howToFix: "Add specific metrics (e.g., revenue growth %, latency cut, or team scale) to recent role bullets."
                      }
                    ]
                ).map((reason: any, idx: number) => {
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

          {/* Multi-Source Grounding & Fairness Verification */}
          {(result.fairnessAudit ||
            (result.groundingSources && result.groundingSources.length > 0) ||
            result.githubVerification) && (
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
                      {result.githubVerification?.status === "verified"
                        ? "Verified"
                        : "Optional"}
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
          )}

          {/* Strict LinkedIn Status Section */}
          <div id="linkedin-network">
            {!hasLinkedInConnected ? (
              <GlassCard className="p-6 border border-zinc-200 dark:border-zinc-800">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-4">
                    <div className="h-11 w-11 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex items-center justify-center text-zinc-600 dark:text-zinc-400 shrink-0">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
                      </svg>
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-sm font-black text-zinc-950 dark:text-white uppercase tracking-wider">
                          LinkedIn Profile: Missing (Not Linked)
                        </h3>
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-800">
                          Excluded From Score
                        </span>
                      </div>
                      <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1 leading-relaxed max-w-2xl">
                        No LinkedIn URL or profile text was provided. LinkedIn consistency checks are skipped and excluded with zero penalty to your resume score.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenConnectLinkedInModal}
                    className="px-4 py-2.5 rounded-xl bg-[#4c1d95] hover:bg-[#7e22ce] text-white text-xs font-bold uppercase tracking-wider transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Connect LinkedIn
                  </button>
                </div>
              </GlassCard>
            ) : (
              <GlassCard className="p-6 border border-zinc-200 dark:border-zinc-800 space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-[#4c1d95] dark:text-purple-400 shrink-0">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
                      </svg>
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-base font-black text-zinc-950 dark:text-white uppercase tracking-tight">
                          LinkedIn Profile Sync
                        </h3>
                        <span className="px-2 py-0.5 rounded bg-purple-500/15 text-[#4c1d95] dark:text-purple-300 border border-purple-500/30 text-[10px] font-bold uppercase tracking-wider">
                          Connected
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                        Cross-checking resume claims against your attached LinkedIn profile.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    {(() => {
                      const safeHref = toSafeExternalHref(linkedinUrl);
                      return safeHref ? (
                        <a
                          href={safeHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-[#4c1d95] dark:text-purple-300 bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 transition-colors duration-150 font-mono flex items-center gap-1.5"
                        >
                          <span>in/{linkedinUrl.replace(/^https?:\/\/(www\.)?linkedin\.com\/(in\/)?/i, "").replace(/\/+$/, "")}</span>
                          <ArrowRight className="w-3 h-3 -rotate-45" />
                        </a>
                      ) : null;
                    })()}
                    <button
                      type="button"
                      onClick={onOpenConnectLinkedInModal}
                      className="text-xs text-zinc-700 dark:text-zinc-300 bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 transition-colors duration-150 flex items-center gap-1.5 cursor-pointer"
                    >
                      <Edit2 className="w-3 h-3 text-[#7e22ce] dark:text-purple-400" />
                      <span>Manage Sync</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onVerifyLinkedInTrust()}
                      disabled={isVerifyingLinkedInTrust}
                      className="text-xs text-white bg-[#4c1d95] hover:bg-[#7e22ce] px-3.5 py-1.5 rounded-xl transition-colors duration-150 flex items-center gap-1.5 cursor-pointer whitespace-nowrap disabled:opacity-50 font-bold"
                    >
                      <ShieldCheck className={`w-3.5 h-3.5 ${isVerifyingLinkedInTrust ? "animate-spin" : ""}`} />
                      <span>{isVerifyingLinkedInTrust ? "Verifying..." : "Verify Trust Score"}</span>
                      {linkedInTrustScore !== null && (
                        <span className="font-mono font-bold tabular-nums ml-1">{linkedInTrustScore}%</span>
                      )}
                    </button>
                    <button
                      id="share-trust-score-linkedin-btn"
                      type="button"
                      onClick={onOpenShareTrustScore}
                      className="text-xs text-zinc-800 dark:text-zinc-200 bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 transition-colors duration-150 flex items-center gap-1.5 cursor-pointer whitespace-nowrap font-bold"
                    >
                      <Share2 className="w-3.5 h-3.5 text-[#7e22ce] dark:text-purple-400" />
                      <span>Share Trust Score</span>
                    </button>
                    <button
                      type="button"
                      onClick={onDownloadNetworkDossier}
                      disabled={isDownloadingNetworkDossier}
                      className="text-xs text-zinc-800 dark:text-zinc-200 bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 transition-colors duration-150 flex items-center gap-1.5 cursor-pointer whitespace-nowrap font-bold disabled:opacity-50"
                    >
                      <Download className="w-3.5 h-3.5 text-[#7e22ce] dark:text-purple-400" />
                      <span>{networkDossierSuccess ? "Saved PDF" : isDownloadingNetworkDossier ? "Exporting..." : "Download PDF Dossier"}</span>
                    </button>
                  </div>
                </div>

                {linkedInTrustScore !== null && (
                  <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-900/80 border border-purple-500/30 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2 text-xs text-zinc-700 dark:text-zinc-300">
                        <ShieldCheck className="w-4 h-4 text-[#7e22ce] dark:text-purple-400 shrink-0" />
                        <span className="font-bold text-zinc-950 dark:text-white">Credibility Score</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#4c1d95] dark:text-purple-300 font-semibold">
                          {linkedInTrustReport?.credibilityTier || (linkedInTrustScore >= 85 ? "Verified High Credibility" : linkedInTrustScore >= 70 ? "Strong Profile Credibility" : "Moderate Credibility")}
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-base font-mono font-bold tabular-nums text-[#4c1d95] dark:text-purple-400">
                          {linkedInTrustScore}% Credibility
                        </span>
                        <button
                          type="button"
                          onClick={onOpenLinkedInVerificationModal}
                          className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white bg-white dark:bg-zinc-950 px-2.5 py-1 rounded-lg border border-zinc-200 dark:border-zinc-800 transition-colors duration-150 cursor-pointer whitespace-nowrap"
                        >
                          Detailed Audit
                        </button>
                      </div>
                    </div>
                    <div className="w-full h-1.5 bg-zinc-200 dark:bg-zinc-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#7e22ce] rounded-full transition-all duration-150"
                        style={{ width: `${linkedInTrustScore}%` }}
                      />
                    </div>
                    {linkedInTrustReport?.verificationSummary && (
                      <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                        {linkedInTrustReport.verificationSummary}
                      </p>
                    )}
                  </div>
                )}

                <div className="flex items-center gap-1 p-1 bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl w-fit">
                  <button
                    type="button"
                    onClick={() => setLinkedInSubView("trust")}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors duration-150 cursor-pointer ${
                      linkedInSubView === "trust"
                        ? "bg-[#4c1d95] text-white"
                        : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white"
                    }`}
                  >
                    Profile Trust Audit
                  </button>
                  <button
                    type="button"
                    onClick={() => setLinkedInSubView("network")}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors duration-150 cursor-pointer ${
                      linkedInSubView === "network"
                        ? "bg-[#4c1d95] text-white"
                        : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white"
                    }`}
                  >
                    Referral Network Graph
                  </button>
                </div>

                {linkedInSubView === "trust" ? (
                  <VerifiedTrustBadgeCard
                    credibilityScore={linkedInTrustScore}
                    credibilityTier={linkedInTrustReport?.credibilityTier}
                    linkedinUrl={linkedinUrl}
                    candidateName={
                      linkedInTrustReport?.candidateName ||
                      (file ? file.name.replace(/\.[^/.]+$/, "") : "Candidate")
                    }
                    targetRole={result.careerPath?.topRole || "Target Role"}
                    trustFactors={linkedInTrustReport?.trustFactors}
                    isVerifying={isVerifyingLinkedInTrust}
                    onVerifyNow={() => onVerifyLinkedInTrust()}
                    onOpenVerificationModal={onOpenLinkedInVerificationModal}
                    onShareTrustScore={onOpenShareTrustScore}
                    onOpenWalkthrough={onOpenWalkthrough}
                  />
                ) : (
                  <Suspense fallback={<LazyPanelFallback />}>
                    <LinkedInConnectionNetwork
                      candidateName={
                        linkedInTrustReport?.candidateName ||
                        (file ? file.name.replace(/\.[^/.]+$/, "") : "Candidate")
                      }
                      targetRole={result.careerPath?.topRole || "Target Role"}
                      linkedinUrl={linkedinUrl}
                      trustScore={linkedInTrustScore}
                      height={480}
                    />
                  </Suspense>
                )}

                {result.linkedinComparison?.hasLinkedIn && (
                  <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800 space-y-5">
                    <div className="grid md:grid-cols-2 gap-6">
                      <div className="bg-zinc-50 dark:bg-zinc-950/60 p-4 rounded-xl border border-zinc-200 dark:border-zinc-800">
                        <h4 className="text-[10px] font-black text-zinc-500 dark:text-zinc-400 uppercase tracking-widest mb-1.5">
                          Resume Headline
                        </h4>
                        <p className="text-zinc-950 dark:text-white text-sm font-bold">
                          {result.linkedinComparison.resumeHeadline}
                        </p>
                      </div>
                      <div className="bg-purple-500/10 p-4 rounded-xl border border-purple-500/25">
                        <h4 className="text-[10px] font-black text-[#4c1d95] dark:text-purple-300 uppercase tracking-widest mb-1.5">
                          LinkedIn Headline
                        </h4>
                        <p className="text-zinc-950 dark:text-white text-sm font-bold">
                          {result.linkedinComparison.linkedinHeadline}
                        </p>
                      </div>
                    </div>
                    {result.linkedinComparison.matchAnalysis && (
                      <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                        {result.linkedinComparison.matchAnalysis}
                      </p>
                    )}
                  </div>
                )}
              </GlassCard>
            )}
          </div>

          {/* Export Full Analyzed Report Banner */}
          <GlassCard className="p-6 border border-zinc-200 dark:border-zinc-800">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-black text-zinc-950 dark:text-white uppercase tracking-wider">
                  Export Complete Analysis Report
                </h3>
                <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1">
                  Save your scorecard, plain-English explanations, and skill audit as PDF or Excel.
                </p>
              </div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <button
                  type="button"
                  onClick={onOpenPdfPreview}
                  className="px-4 py-2 rounded-xl bg-[#4c1d95] hover:bg-[#7e22ce] text-white font-bold text-xs uppercase tracking-wider transition-colors duration-150 flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Eye className="w-3.5 h-3.5" /> PDF Preview
                </button>
                <button
                  type="button"
                  onClick={onPrintFullReport}
                  className="px-4 py-2 rounded-xl bg-zinc-950 dark:bg-white hover:bg-zinc-800 dark:hover:bg-zinc-200 text-white dark:text-zinc-950 font-bold text-xs uppercase tracking-wider transition-colors duration-150 flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Printer className="w-3.5 h-3.5" /> Print Report
                </button>
                <button
                  type="button"
                  onClick={onExportExcel}
                  className="px-4 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 font-bold text-xs uppercase tracking-wider transition-colors duration-150 flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-[#7e22ce] dark:text-purple-400" /> Export Excel
                </button>
              </div>
            </div>
          </GlassCard>
        </>
      )}
    </div>
  );
};
