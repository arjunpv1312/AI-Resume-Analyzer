import React, { lazy, Suspense } from "react";
import {
  Award,
  BrainCircuit,
  Copy,
  FileText,
  Layers,
  Loader2,
  Search,
  Wand2,
} from "lucide-react";
import { GlassCard } from "./ScorecardPrimitives";
import { PanelErrorBoundary } from "./AppErrorBoundary";
import { CareerTrajectorySection } from "./CareerTrajectorySection";
import { CareerActionPlanSection } from "./CareerActionPlanSection";
import type { AnalysisResult } from "../types";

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

function safeCopyText(text: string): void {
  if (text && navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(text).catch(() => {});
  }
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
  return (
    <div className="space-y-8">
      <CareerTrajectorySection result={result} />

      <div className="grid lg:grid-cols-12 gap-8">
        <CareerActionPlanSection
          result={result}
          checkedActionItems={checkedActionItems}
          onToggleActionItem={onToggleActionItem}
          selectedRecommendation={selectedRecommendation}
          recommendationDetail={recommendationDetail}
          isGeneratingRecDetail={isGeneratingRecDetail}
          onExpandRecommendation={onExpandRecommendation}
          onFixInCopilot={onFixInCopilot}
        />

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
                  aria-label="Copy headline draft"
                  onClick={() => safeCopyText(result.resumeRewriteDraft || "")}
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
              onClick={() => safeCopyText(result.coverLetterDraft || "")}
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
