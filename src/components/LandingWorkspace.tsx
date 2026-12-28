import React, { Suspense } from "react";
import { AlertCircle, ArrowRight, Loader2, RefreshCw, ShieldCheck, X, Zap } from "lucide-react";
import { PanelErrorBoundary } from "./AppErrorBoundary";
import { LandingJobDescriptionCard, LandingResumeInputCard } from "./LandingInputPanels";
import { LandingHowItWorksSection } from "./LandingTrustSections";
import type { HighlightData, StickyNoteData } from "./PdfAnnotatorPanel";
import type { AnalysisResult } from "../types";
import { lazyWithRetry } from "../utils/lazyWithRetry";
import {
  SAMPLE_JOB_DESCRIPTION,
  SAMPLE_LINKEDIN_DATA,
  SAMPLE_LINKEDIN_URL,
  createSampleResumeFile,
} from "../data/sampleResume";

const PdfAnnotatorPanel = lazyWithRetry(() =>
  import("./PdfAnnotatorPanel").then((m) => ({ default: m.PdfAnnotatorPanel }))
);

const LazyPanelFallback = () => (
  <div className="h-40 w-full rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/40 flex items-center justify-center">
    <Loader2 className="h-5 w-5 animate-spin text-violet-600 dark:text-violet-400" />
  </div>
);

export interface PortfolioVerificationState {
  status: "verified" | "unreachable" | "invalid_url" | "missing_excluded";
  provider?: "github" | "portfolio";
  profileHandle?: string;
  normalizedUrl?: string;
  publicRepos?: number;
  topLanguages?: string[];
  highlights?: string[];
  summary?: string;
  error?: string;
}

interface LandingWorkspaceProps {
  currentTheme: string;
  file: File | null;
  setFile: React.Dispatch<React.SetStateAction<File | null>>;
  resumeInputMode: "file" | "paste";
  setResumeInputMode: React.Dispatch<React.SetStateAction<"file" | "paste">>;
  pastedResumeText: string;
  setPastedResumeText: React.Dispatch<React.SetStateAction<string>>;
  jobDescription: string;
  setJobDescription: React.Dispatch<React.SetStateAction<string>>;
  linkedinUrl: string;
  setLinkedinUrl: React.Dispatch<React.SetStateAction<string>>;
  setLinkedinData: React.Dispatch<React.SetStateAction<string>>;
  linkedInTrustScore: number | null;
  setLinkedInTrustScore: React.Dispatch<React.SetStateAction<number | null>>;
  linkedInTrustReport: any | null;
  setLinkedInTrustReport: React.Dispatch<React.SetStateAction<any | null>>;
  isVerifyingLinkedInTrust: boolean;
  portfolioUrl: string;
  setPortfolioUrl: React.Dispatch<React.SetStateAction<string>>;
  portfolioVerification: PortfolioVerificationState | null;
  setPortfolioVerification: React.Dispatch<React.SetStateAction<PortfolioVerificationState | null>>;
  isVerifyingPortfolio: boolean;
  isAnalyzing: boolean;
  elapsedTime: number;
  analysisStep: string;
  error: string | null;
  setError: React.Dispatch<React.SetStateAction<string | null>>;
  getRootProps: () => any;
  getInputProps: () => any;
  isDragActive: boolean;
  isDragReject: boolean;
  stickyNotes: StickyNoteData[];
  setStickyNotes: React.Dispatch<React.SetStateAction<StickyNoteData[]>>;
  highlights: HighlightData[];
  setHighlights: React.Dispatch<React.SetStateAction<HighlightData[]>>;
  pageSummaries: Record<number, string>;
  setPageSummaries: React.Dispatch<React.SetStateAction<Record<number, string>>>;
  result: AnalysisResult | null;
  onTakeSnapshot: () => void;
  onAnalyze: () => void;
  onVerifyLinkedInTrust: (customUrl?: string, customData?: string) => void;
  onVerifyPortfolioLink: (customUrl?: string) => void;
  onOpenConnectLinkedInModal: () => void;
  onOpenLinkedInVerificationModal: () => void;
}

export const LandingWorkspace: React.FC<LandingWorkspaceProps> = ({
  currentTheme,
  file,
  setFile,
  resumeInputMode,
  setResumeInputMode,
  pastedResumeText,
  setPastedResumeText,
  jobDescription,
  setJobDescription,
  linkedinUrl,
  setLinkedinUrl,
  setLinkedinData,
  linkedInTrustScore,
  setLinkedInTrustScore,
  linkedInTrustReport,
  setLinkedInTrustReport,
  isVerifyingLinkedInTrust,
  portfolioUrl,
  setPortfolioUrl,
  portfolioVerification,
  setPortfolioVerification,
  isVerifyingPortfolio,
  isAnalyzing,
  elapsedTime,
  analysisStep,
  error,
  setError,
  getRootProps,
  getInputProps,
  isDragActive,
  isDragReject,
  stickyNotes,
  setStickyNotes,
  highlights,
  setHighlights,
  pageSummaries,
  setPageSummaries,
  result,
  onTakeSnapshot,
  onAnalyze,
  onVerifyLinkedInTrust,
  onVerifyPortfolioLink,
  onOpenConnectLinkedInModal,
  onOpenLinkedInVerificationModal,
}) => {
  const applySampleDemo = (includeLinkedInData: boolean) => {
    setFile(createSampleResumeFile());
    setJobDescription(SAMPLE_JOB_DESCRIPTION);
    setLinkedinUrl(SAMPLE_LINKEDIN_URL);
    if (includeLinkedInData) {
      setLinkedinData(SAMPLE_LINKEDIN_DATA);
    }
  };

  const hasResumeInput = Boolean(file || pastedResumeText.trim());

  return (
    <div key="landing" className="max-w-4xl mx-auto">
      {/* Hero Section */}
      <div className="text-center mb-10 relative">
        <h2 className="text-4xl md:text-5xl font-black font-display text-zinc-950 dark:text-white mb-4 tracking-tight leading-[1.08]">
          Resume Diagnostics &{" "}
          <span className="glow-text-accent">ATS Alignment</span>
        </h2>
        <p className="text-zinc-600 dark:text-zinc-400 text-sm md:text-base max-w-2xl mx-auto font-medium leading-relaxed">
          Upload or paste your resume alongside a target job description to get an exact ATS score, missing skill breakdown, and one-click bullet fixes.
        </p>

        {/* Optional LinkedIn Verification Shortcut */}
        <div className="mt-5 flex justify-center">
          <button
            id="hero-verify-linkedin-badge"
            type="button"
            onClick={onOpenLinkedInVerificationModal}
            className="group inline-flex items-center gap-2.5 px-4 py-2 min-h-[40px] max-w-full rounded-xl bg-white/95 dark:bg-[#111116]/95 border border-zinc-200 dark:border-zinc-800 hover:border-purple-700/60 dark:hover:border-purple-400/70 shadow-sm transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-700 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-950"
            title="Verify your LinkedIn profile before uploading a resume (optional)"
          >
            <span className="w-6 h-6 rounded-lg bg-purple-700/10 dark:bg-purple-500/20 flex items-center justify-center text-purple-800 dark:text-purple-300 shrink-0">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
              </svg>
            </span>

            <span className="text-xs font-extrabold tracking-wide text-zinc-950 dark:text-white group-hover:text-purple-800 dark:group-hover:text-purple-300 transition-colors duration-150">
              Verify LinkedIn Profile
            </span>

            <span aria-hidden="true" className="h-4 w-px bg-zinc-200 dark:bg-zinc-700" />

            <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
              <ShieldCheck className="w-3.5 h-3.5 text-purple-800 dark:text-purple-400 shrink-0" />
              <span className="text-xs font-black text-purple-800 dark:text-purple-300">
                {linkedInTrustScore !== null ? `${linkedInTrustScore}%` : "Optional"}
              </span>
            </span>

            <ArrowRight className="w-3.5 h-3.5 text-zinc-400 group-hover:text-purple-800 dark:group-hover:text-purple-300 transition-colors duration-150 shrink-0" />
          </button>
        </div>
      </div>

      {/* Upload / Paste Workspace */}
      <div className="grid md:grid-cols-2 gap-6">
        <LandingResumeInputCard
          currentTheme={currentTheme}
          file={file}
          setFile={setFile}
          resumeInputMode={resumeInputMode}
          setResumeInputMode={setResumeInputMode}
          pastedResumeText={pastedResumeText}
          setPastedResumeText={setPastedResumeText}
          getRootProps={getRootProps}
          getInputProps={getInputProps}
          isDragActive={isDragActive}
          isDragReject={isDragReject}
          linkedinUrl={linkedinUrl}
          setLinkedinUrl={setLinkedinUrl}
          setLinkedinData={setLinkedinData}
          linkedInTrustScore={linkedInTrustScore}
          setLinkedInTrustScore={setLinkedInTrustScore}
          linkedInTrustReport={linkedInTrustReport}
          setLinkedInTrustReport={setLinkedInTrustReport}
          isVerifyingLinkedInTrust={isVerifyingLinkedInTrust}
          portfolioUrl={portfolioUrl}
          setPortfolioUrl={setPortfolioUrl}
          portfolioVerification={portfolioVerification}
          setPortfolioVerification={setPortfolioVerification}
          isVerifyingPortfolio={isVerifyingPortfolio}
          onApplySampleDemo={applySampleDemo}
          onVerifyLinkedInTrust={onVerifyLinkedInTrust}
          onVerifyPortfolioLink={onVerifyPortfolioLink}
          onOpenConnectLinkedInModal={onOpenConnectLinkedInModal}
          onOpenLinkedInVerificationModal={onOpenLinkedInVerificationModal}
        />

        <LandingJobDescriptionCard
          jobDescription={jobDescription}
          setJobDescription={setJobDescription}
        />
      </div>

      {file && file.type === "application/pdf" && (
        <div className="mt-8">
          <PanelErrorBoundary compact title="PDF Preview & Annotator">
            <Suspense fallback={<LazyPanelFallback />}>
              <PdfAnnotatorPanel
                file={file}
                result={result}
                stickyNotes={stickyNotes}
                setStickyNotes={setStickyNotes}
                highlights={highlights}
                setHighlights={setHighlights}
                pageSummaries={pageSummaries}
                setPageSummaries={setPageSummaries}
                onTakeSnapshot={onTakeSnapshot}
              />
            </Suspense>
          </PanelErrorBoundary>
        </div>
      )}

      <div className="mt-16 text-center">
        <button
          id="initiateAnalysis"
          type="button"
          onClick={onAnalyze}
          disabled={!hasResumeInput || isAnalyzing}
          className={`btn-primary px-16 py-5 text-sm font-black uppercase tracking-[0.2em] flex flex-col items-center gap-1 mx-auto
            ${!hasResumeInput || isAnalyzing ? "opacity-50 grayscale" : ""}`}
        >
          {isAnalyzing ? (
            <>
              <div className="flex items-center gap-4">
                <div className="h-5 w-5 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                <span>Analyzing: {elapsedTime.toFixed(1)}s</span>
              </div>
              <span className="text-[10px] text-violet-200 tracking-widest block opacity-90 mt-1 uppercase">
                {analysisStep}
              </span>
            </>
          ) : (
            <div className="flex items-center gap-4">
              <Zap className="h-5 w-5 fill-current" />
              Analyze Resume
            </div>
          )}
        </button>

        {error && (
          <div
            role="alert"
            className="mt-8 max-w-2xl mx-auto p-5 rounded-2xl border text-left flex items-start gap-4 transition-colors duration-150 relative bg-rose-500/10 border-rose-500/25 text-rose-700 dark:text-rose-300 shadow-sm"
          >
            <div className="shrink-0 mt-0.5">
              <div className="w-10 h-10 rounded-xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center text-rose-600 dark:text-rose-400">
                <AlertCircle className="h-5 w-5" />
              </div>
            </div>
            <div className="flex-1 space-y-2 pr-6">
              <div className="flex items-center gap-2 flex-wrap">
                <h4 className="text-xs font-black uppercase tracking-wider text-rose-600 dark:text-rose-400">
                  Analysis Interrupted
                </h4>
              </div>
              <p className="text-xs text-zinc-700 dark:text-zinc-300 font-medium leading-relaxed">
                {error}
              </p>

              {hasResumeInput && (
                <div className="pt-2 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={onAnalyze}
                    disabled={isAnalyzing}
                    className="px-3 py-1.5 rounded-xl bg-[#4c1d95] hover:bg-[#7e22ce] text-white text-[11px] font-black flex items-center gap-1.5 transition-colors duration-150 shadow-sm cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Retry Analysis</span>
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setError(null)}
              className="absolute top-4 right-4 text-zinc-500 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white p-1 rounded-lg hover:bg-zinc-200/60 dark:hover:bg-white/10 transition-colors duration-150 cursor-pointer"
              title="Dismiss error message"
              aria-label="Dismiss error message"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      <LandingHowItWorksSection onTryDemo={() => applySampleDemo(false)} />
    </div>
  );
};
