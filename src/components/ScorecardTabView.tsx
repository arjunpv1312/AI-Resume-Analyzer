import React from "react";
import {
  AlertCircle,
  Briefcase,
  CheckCircle2,
  Eye,
  FileSpreadsheet,
  Printer,
  TrendingUp,
  XCircle,
} from "lucide-react";
import { GlassCard, ScoringCircle } from "./ScorecardPrimitives";
import {
  clampScorePct,
  ScorecardFairnessAuditPanel,
  ScorecardReasoningLedger,
} from "./ScorecardReasoningPanels";
import { ScorecardLinkedInSection } from "./ScorecardLinkedInSection";
import type { AnalysisResult } from "../types";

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
  const coreSignals = [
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
  ];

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
                <h2 className="text-xl font-black text-zinc-950 dark:text-white font-display uppercase tracking-wider">
                  Executive Summary
                </h2>
                <p className="text-purple-800 dark:text-purple-400 text-xs font-bold uppercase tracking-widest">
                  Plain-English Hiring Fit Brief
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 self-start sm:self-auto">
              <button
                type="button"
                onClick={onOpenPdfPreview}
                className="px-4 py-2 rounded-xl bg-[#4c1d95] hover:bg-[#7e22ce] text-white font-bold text-xs uppercase tracking-wider transition-colors duration-150 flex items-center gap-2 shadow-sm cursor-pointer whitespace-nowrap shrink-0"
                title="Preview and toggle sections to include in PDF report"
              >
                <Eye className="w-4 h-4" /> PDF Preview
              </button>
              <button
                type="button"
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
                {result.executiveSummary ||
                  `Based on an overall match of ${result.overallScore}%, this resume demonstrates ${result.skillsMatch}% skill alignment for the ${result.careerPath.topRole} role.`}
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
                  {(result.missingSkills || result.skillGapReport?.map((s) => s.skill) || [])
                    .slice(0, 3)
                    .map((skill, idx) => (
                      <li key={`crit-gap-${skill || idx}-${idx}`} className="flex items-center gap-2.5">
                        <XCircle className="h-3.5 w-3.5 text-rose-600 dark:text-rose-400 shrink-0" />
                        <span className="text-xs font-medium text-zinc-800 dark:text-zinc-200">{skill}</span>
                      </li>
                    ))}
                  {!result.missingSkills?.length && !result.skillGapReport?.length && (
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
                  score={result.formattingHealthScore || result.atsAnalysis.formattingScore || 0}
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
                {coreSignals.map((m, i) => {
                  const clamped = clampScorePct(m.score);
                  return (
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
                      <div
                        className="h-1.5 w-full bg-zinc-200 dark:bg-zinc-800 rounded-full overflow-hidden"
                        role="progressbar"
                        aria-label={m.label}
                        aria-valuenow={clamped}
                        aria-valuemin={0}
                        aria-valuemax={100}
                      >
                        <div
                          className="h-full rounded-full transition-all duration-150"
                          style={{
                            width: `${clamped}%`,
                            backgroundColor: m.color,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </GlassCard>
          </div>

          <ScorecardReasoningLedger
            result={result}
            onCalibrateWeights={onCalibrateWeights}
            onOpenResumeBuilder={onOpenResumeBuilder}
          />

          <ScorecardFairnessAuditPanel result={result} />

          <ScorecardLinkedInSection
            result={result}
            file={file}
            hasLinkedInConnected={hasLinkedInConnected}
            linkedinUrl={linkedinUrl}
            linkedInTrustScore={linkedInTrustScore}
            linkedInTrustReport={linkedInTrustReport}
            isVerifyingLinkedInTrust={isVerifyingLinkedInTrust}
            linkedInSubView={linkedInSubView}
            setLinkedInSubView={setLinkedInSubView}
            isDownloadingNetworkDossier={isDownloadingNetworkDossier}
            networkDossierSuccess={networkDossierSuccess}
            onOpenConnectLinkedInModal={onOpenConnectLinkedInModal}
            onOpenLinkedInVerificationModal={onOpenLinkedInVerificationModal}
            onOpenShareTrustScore={onOpenShareTrustScore}
            onOpenWalkthrough={onOpenWalkthrough}
            onVerifyLinkedInTrust={onVerifyLinkedInTrust}
            onDownloadNetworkDossier={onDownloadNetworkDossier}
          />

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
