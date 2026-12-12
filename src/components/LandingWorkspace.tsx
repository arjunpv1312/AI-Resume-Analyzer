import React, { lazy, Suspense } from "react";
import {
  AlertCircle,
  ArrowRight,
  FileText,
  Globe,
  Layers,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Target,
  Upload,
  X,
  Zap,
} from "lucide-react";
import { GlassCard } from "./ScorecardPrimitives";
import type { HighlightData, StickyNoteData } from "./PdfAnnotatorPanel";
import type { AnalysisResult } from "../types";
import {
  ROLE_PRESETS,
  SAMPLE_JOB_DESCRIPTION,
  SAMPLE_LINKEDIN_DATA,
  SAMPLE_LINKEDIN_URL,
  createSampleResumeFile,
} from "../data/sampleResume";

const PdfAnnotatorPanel = lazy(() =>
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
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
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
        <GlassCard delay={0.1}>
          <div className="flex items-center justify-between gap-2 mb-5">
            <h3 className="text-sm font-black text-zinc-950 dark:text-white uppercase tracking-widest flex items-center gap-2">
              <Layers className="h-4 w-4 text-purple-800 dark:text-purple-400" />
              Resume Input
            </h3>
            <div className="flex items-center p-1 bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl text-[11px] font-bold">
              <button
                type="button"
                onClick={() => setResumeInputMode("file")}
                className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  resumeInputMode === "file"
                    ? "bg-white dark:bg-zinc-950 text-violet-700 dark:text-violet-300 shadow-sm"
                    : "text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
                }`}
              >
                Upload File
              </button>
              <button
                type="button"
                onClick={() => setResumeInputMode("paste")}
                className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  resumeInputMode === "paste"
                    ? "bg-white dark:bg-zinc-950 text-violet-700 dark:text-violet-300 shadow-sm"
                    : "text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
                }`}
              >
                Paste Text
              </button>
            </div>
          </div>

          {resumeInputMode === "paste" ? (
            <div className="relative">
              <textarea
                value={pastedResumeText}
                onChange={(e) => {
                  setPastedResumeText(e.target.value);
                  if (file && file.name === "Pasted_Resume.txt") {
                    setFile(null);
                  }
                }}
                placeholder="Paste your plain-text resume here (Summary, Experience, Skills, Education)..."
                className="w-full h-[14rem] bg-zinc-50 dark:bg-[#0D0D12] border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 text-xs text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-violet-600 focus:ring-1 focus:ring-violet-600 transition-all resize-none font-medium leading-relaxed custom-scrollbar"
              />
              <div className="mt-2 flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-400">
                <span className="font-mono tabular-nums">
                  {pastedResumeText.trim() ? `${pastedResumeText.trim().length} chars` : "Ready for text input"}
                </span>
                {pastedResumeText.trim() && (
                  <button
                    type="button"
                    onClick={() => {
                      setPastedResumeText("");
                      if (file && file.name === "Pasted_Resume.txt") setFile(null);
                    }}
                    className="text-rose-600 dark:text-rose-400 hover:underline font-bold cursor-pointer"
                  >
                    Clear text
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div
              {...(getRootProps() as any)}
              className={`group relative rounded-2xl transition-colors duration-150 cursor-pointer text-center h-[14rem] flex flex-col items-center justify-center overflow-hidden
                ${isDragReject ? "bg-rose-500/10 border-rose-500/50" : isDragActive ? "bg-purple-500/10 border-purple-500/50" : "bg-zinc-50 hover:bg-zinc-100 dark:bg-zinc-900/50 dark:hover:bg-zinc-900"}`}
            >
              <div
                className="absolute inset-0 border-2 border-dashed rounded-2xl opacity-60 transition-colors duration-150 group-hover:border-purple-700/60"
                style={{
                  borderColor: isDragReject
                    ? "#e11d48"
                    : isDragActive
                      ? "#7e22ce"
                      : currentTheme === "figma-dark"
                        ? "rgba(255,255,255,0.18)"
                        : "rgba(113,113,122,0.38)",
                }}
              />
              <input {...getInputProps()} />

              <div className="absolute top-0 right-0 p-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                <ShieldCheck className="h-4 w-4 text-zinc-500" />
              </div>

              <div className="flex flex-col items-center gap-4 relative z-10 transition-transform duration-300 group-hover:-translate-y-1">
                <div className="h-14 w-14 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center border border-zinc-200 dark:border-zinc-700 shadow-sm relative z-10">
                  {isDragReject ? (
                    <AlertCircle className="h-6 w-6 transition-colors duration-300 text-rose-600 dark:text-rose-400" />
                  ) : (
                    <Upload
                      className={`h-6 w-6 transition-colors duration-300 ${isDragActive ? "text-violet-600 dark:text-violet-400" : "text-zinc-600 dark:text-zinc-400 group-hover:text-violet-700 dark:group-hover:text-violet-300"}`}
                    />
                  )}
                </div>

                {file ? (
                  <div className="space-y-1.5 px-6">
                    <p className="text-violet-700 dark:text-violet-300 font-black text-sm uppercase tracking-tight truncate max-w-[250px]">
                      {file.name}
                    </p>
                    <div className="flex items-center justify-center gap-2">
                      <div className="w-1.5 h-1.5 rounded-full bg-violet-600 dark:bg-violet-400" />
                      <p className="text-zinc-500 dark:text-zinc-400 text-[9px] font-black uppercase tracking-[0.2em]">
                        Ready For Analysis
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <p
                      className={`font-black text-[13px] uppercase tracking-widest transition-colors ${isDragReject ? "text-rose-600 dark:text-rose-400" : "text-zinc-800 dark:text-zinc-200"}`}
                    >
                      {isDragReject
                        ? "Unsupported Format"
                        : "Drop Resume PDF, DOCX, or TXT"}
                    </p>
                    <div className="flex items-center justify-center gap-4 text-zinc-500">
                      <div className="flex flex-col items-center gap-1 opacity-70 group-hover:opacity-100 transition-opacity">
                        <FileText className="h-4 w-4" />
                        <span className="text-[9px] font-black tracking-widest uppercase">PDF</span>
                      </div>
                      <div className="flex flex-col items-center gap-1 opacity-70 group-hover:opacity-100 transition-opacity">
                        <FileText className="h-4 w-4" />
                        <span className="text-[9px] font-black tracking-widest uppercase">DOCX</span>
                      </div>
                      <div className="flex flex-col items-center gap-1 opacity-70 group-hover:opacity-100 transition-opacity">
                        <FileText className="h-4 w-4" />
                        <span className="text-[9px] font-black tracking-widest uppercase">TXT</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="flex justify-center mt-3">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                applySampleDemo(true);
              }}
              className="text-[10px] font-black text-violet-700 dark:text-violet-400 hover:text-violet-900 dark:hover:text-violet-300 uppercase tracking-widest bg-violet-500/10 hover:bg-violet-500/20 px-4 py-2 rounded-lg transition-all border border-violet-500/30 hover:border-violet-500/50 cursor-pointer"
            >
              Use Sample Resume & Job Description
            </button>
          </div>

          <div className="mt-4 border-t border-zinc-200 dark:border-zinc-800 pt-4 space-y-3">
            <div className="group relative w-full">
              {linkedinUrl ? (
                <div className="w-full flex flex-col gap-2.5 p-3 rounded-xl border border-violet-500/35 bg-violet-500/5 dark:bg-violet-950/20 transition-all">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={onOpenConnectLinkedInModal}
                      className="flex items-center gap-3 text-left overflow-hidden flex-1 cursor-pointer"
                    >
                      <svg
                        width="20"
                        height="20"
                        viewBox="0 0 24 24"
                        fill="currentColor"
                        aria-hidden="true"
                        className="shrink-0 text-violet-700 dark:text-violet-400"
                      >
                        <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
                      </svg>
                      <div className="overflow-hidden">
                        <div className="flex items-center gap-2 text-xs text-zinc-950 dark:text-white">
                          <span className="font-bold tracking-wide">
                            LinkedIn Connected
                          </span>
                          <span aria-hidden="true" className="text-zinc-400">·</span>
                          <span className="text-violet-700 dark:text-violet-400 font-semibold text-[11px]">
                            Active
                          </span>
                        </div>
                        <p className="text-[10px] text-zinc-600 dark:text-zinc-400 font-mono truncate max-w-[180px] sm:max-w-xs">
                          {linkedinUrl.replace(/^https?:\/\/(www\.)?linkedin\.com\//i, "")}
                        </p>
                      </div>
                    </button>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onVerifyLinkedInTrust()}
                        disabled={isVerifyingLinkedInTrust}
                        className="text-[11px] font-bold text-violet-800 dark:text-violet-300 hover:text-violet-950 dark:hover:text-white bg-violet-500/15 hover:bg-violet-500/25 px-3 py-1.5 rounded-lg border border-violet-500/35 transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-50"
                        title="Perform real-time verification of LinkedIn profile data against resume content"
                      >
                        <ShieldCheck className={`w-3.5 h-3.5 text-violet-700 dark:text-violet-400 ${isVerifyingLinkedInTrust ? "animate-spin" : ""}`} />
                        <span>{isVerifyingLinkedInTrust ? "Verifying..." : "LinkedIn Trust Score"}</span>
                        {linkedInTrustScore !== null && (
                          <span className="font-mono font-bold tabular-nums text-zinc-950 dark:text-white ml-0.5">
                            {linkedInTrustScore}%
                          </span>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={onOpenConnectLinkedInModal}
                        className="text-[11px] font-semibold text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 px-2.5 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 transition-all whitespace-nowrap cursor-pointer"
                      >
                        Manage
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setLinkedinUrl("");
                          setLinkedinData("");
                          setLinkedInTrustScore(null);
                          setLinkedInTrustReport(null);
                          sessionStorage.removeItem("current_linkedin_trust_score");
                          sessionStorage.removeItem("current_linkedin_trust_report");
                        }}
                        className="p-1.5 text-zinc-500 dark:text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-all cursor-pointer"
                        title="Disconnect LinkedIn profile"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col sm:flex-row items-stretch gap-2">
                  <button
                    type="button"
                    onClick={onOpenConnectLinkedInModal}
                    className="flex-1 flex items-center justify-center gap-2.5 py-3 px-4 rounded-xl border transition-colors duration-150 bg-zinc-100 hover:bg-zinc-200/80 dark:bg-zinc-900 dark:hover:bg-zinc-800 border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 cursor-pointer whitespace-nowrap"
                  >
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                      aria-hidden="true"
                      className="shrink-0 text-purple-800 dark:text-purple-400"
                    >
                      <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
                    </svg>
                    <span className="text-xs font-bold tracking-wide">
                      Connect LinkedIn Profile
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onVerifyLinkedInTrust()}
                    disabled={isVerifyingLinkedInTrust}
                    className="px-4 py-3 rounded-xl bg-violet-500/15 hover:bg-violet-500/25 border border-violet-500/35 text-violet-800 dark:text-violet-300 hover:text-violet-950 dark:hover:text-white text-xs font-bold transition-all flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                    title="Verify public LinkedIn profile data against your resume content in real time"
                  >
                    <ShieldCheck className={`w-4 h-4 text-violet-700 dark:text-violet-400 ${isVerifyingLinkedInTrust ? "animate-spin" : ""}`} />
                    <span>{isVerifyingLinkedInTrust ? "Verifying..." : "LinkedIn Trust Score"}</span>
                    {linkedInTrustScore !== null && (
                      <span className="font-mono font-bold tabular-nums text-zinc-950 dark:text-white">
                        {linkedInTrustScore}%
                      </span>
                    )}
                  </button>
                </div>
              )}
            </div>

            {/* Optional GitHub / Public Portfolio Verification */}
            <div className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/60 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="portfolio-url-input"
                  className="text-[11px] font-bold text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5"
                >
                  <Globe className="w-3.5 h-3.5 text-violet-700 dark:text-violet-400" />
                  <span>GitHub or Portfolio URL (Optional)</span>
                </label>
                <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                  Zero penalty if omitted
                </span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  id="portfolio-url-input"
                  type="url"
                  value={portfolioUrl}
                  onChange={(e) => {
                    setPortfolioUrl(e.target.value);
                    if (portfolioVerification) setPortfolioVerification(null);
                  }}
                  placeholder="https://github.com/username or https://your-portfolio.dev"
                  className="flex-1 px-3 py-2 rounded-lg bg-white dark:bg-[#09090b] border border-zinc-300 dark:border-zinc-700 text-xs text-zinc-900 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:border-violet-600"
                />
                <button
                  type="button"
                  onClick={() => onVerifyPortfolioLink()}
                  disabled={isVerifyingPortfolio || !portfolioUrl.trim()}
                  className="px-3 py-2 rounded-lg bg-violet-500/15 hover:bg-violet-500/25 border border-violet-500/35 text-violet-800 dark:text-violet-300 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45"
                >
                  {isVerifyingPortfolio ? "Checking..." : "Verify"}
                </button>
              </div>
              {portfolioVerification && portfolioVerification.status !== "missing_excluded" && (
                <div
                  className={`text-[11px] px-2.5 py-1.5 rounded-lg border ${
                    portfolioVerification.status === "verified"
                      ? "bg-violet-500/10 border-violet-500/30 text-violet-900 dark:text-violet-200"
                      : "bg-zinc-100 dark:bg-zinc-800 border-zinc-300 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300"
                  }`}
                >
                  {portfolioVerification.summary}
                </div>
              )}
            </div>

            {/* Real-Time Credibility Score Display inside the LinkedIn Connection Section */}
            {linkedInTrustScore !== null && (
              <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-900/95 border border-violet-500/30 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-300">
                    <ShieldCheck className="w-4 h-4 text-violet-700 dark:text-violet-400 shrink-0" />
                    <span className="font-semibold text-zinc-950 dark:text-white">Credibility Score</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-violet-700 dark:text-violet-300 font-medium">
                      {linkedInTrustReport?.credibilityTier ||
                        (linkedInTrustScore >= 85
                          ? "Verified High Credibility"
                          : linkedInTrustScore >= 70
                          ? "Strong Profile Credibility"
                          : "Moderate Credibility")}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-base font-mono font-bold tabular-nums text-violet-700 dark:text-violet-400">
                      {linkedInTrustScore}%
                    </span>
                    <button
                      type="button"
                      onClick={onOpenLinkedInVerificationModal}
                      className="text-[11px] font-semibold text-zinc-600 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white underline underline-offset-2 cursor-pointer whitespace-nowrap"
                    >
                      Full Audit
                    </button>
                  </div>
                </div>
                <div className="w-full h-1.5 bg-zinc-200 dark:bg-zinc-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-violet-600 rounded-full transition-all duration-500"
                    style={{ width: `${linkedInTrustScore}%` }}
                  />
                </div>
                {linkedInTrustReport?.trustFactors && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 pt-0.5">
                    {linkedInTrustReport.trustFactors.map((tf: any, idx: number) => (
                      <div
                        key={`landing-tf-${tf.name}-${idx}`}
                        className="flex items-center justify-between text-[10px] text-zinc-600 dark:text-zinc-400 bg-white dark:bg-zinc-950/60 px-2 py-1 rounded border border-zinc-200 dark:border-zinc-800"
                      >
                        <span className="truncate pr-1">{tf.name.split(" ")[0]}</span>
                        <span className="font-mono font-semibold tabular-nums text-zinc-900 dark:text-zinc-200">
                          {tf.score}%
                        </span>
                      </div>
                    ))}
                  </div>
                )}
                {linkedInTrustReport?.verificationSummary && (
                  <p className="text-[11px] text-zinc-600 dark:text-zinc-400 leading-relaxed">
                    {linkedInTrustReport.verificationSummary}
                  </p>
                )}
              </div>
            )}
          </div>
        </GlassCard>

        <GlassCard delay={0.2}>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h3 className="text-sm font-black text-zinc-950 dark:text-white uppercase tracking-widest flex items-center gap-2">
              <Target className="h-4 w-4 text-violet-600 dark:text-violet-400" />
              Target Role & JD
            </h3>
            <div className="flex items-center gap-1.5">
              {jobDescription.trim() && (
                <button
                  type="button"
                  onClick={() => setJobDescription("")}
                  className="text-[10px] font-bold text-zinc-500 hover:text-zinc-900 dark:hover:text-white px-2.5 py-1 rounded-lg border border-zinc-200 dark:border-zinc-800 transition-colors cursor-pointer"
                >
                  Clear
                </button>
              )}
              <button
                type="button"
                onClick={() => setJobDescription(ROLE_PRESETS[0].jd)}
                className="text-[10px] font-black uppercase tracking-widest text-violet-700 dark:text-violet-300 hover:text-violet-900 dark:hover:text-white transition-colors flex items-center gap-1 bg-violet-500/10 px-3 py-1.5 rounded-lg border border-violet-500/25 hover:bg-violet-500/20 cursor-pointer"
              >
                <Zap className="h-3 w-3" /> Quick Fill
              </button>
            </div>
          </div>

          {/* 1-Click Role Presets */}
          <div className="flex flex-wrap items-center gap-1.5 mb-3">
            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mr-1">
              Presets:
            </span>
            {ROLE_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => setJobDescription(preset.jd)}
                className="px-2.5 py-1 rounded-lg bg-zinc-100 dark:bg-zinc-900 hover:bg-violet-500/15 border border-zinc-200 dark:border-zinc-800 hover:border-violet-500/35 text-[11px] font-bold text-zinc-700 dark:text-zinc-300 hover:text-violet-800 dark:hover:text-violet-300 transition-colors cursor-pointer whitespace-nowrap"
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="relative group">
            <textarea
              value={jobDescription}
              onChange={(e) => {
                setJobDescription(e.target.value);
                e.target.style.height = "inherit";
                e.target.style.height = `${e.target.scrollHeight}px`;
              }}
              placeholder="Paste the target job description to calibrate keywords and skill benchmarks..."
              className="w-full min-h-[12rem] max-h-[30rem] bg-zinc-50 dark:bg-[#0D0D12] border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-violet-600 focus:ring-1 focus:ring-violet-600 transition-all resize-y font-medium leading-relaxed custom-scrollbar relative z-10 shadow-inner"
            />
            <div className="absolute bottom-3.5 right-4 text-[9px] font-bold uppercase tracking-widest text-zinc-500 dark:text-zinc-400 pointer-events-none z-20 bg-zinc-100/90 dark:bg-zinc-900/90 px-2 py-1 rounded border border-zinc-200 dark:border-zinc-800">
              {jobDescription.length > 0
                ? `${jobDescription.length} chars`
                : "Optional Context"}
            </div>
          </div>
        </GlassCard>
      </div>

      {file && file.type === "application/pdf" && (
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
      )}

      <div className="mt-16 text-center">
        <button
          id="initiateAnalysis"
          onClick={onAnalyze}
          disabled={(!file && !pastedResumeText.trim()) || isAnalyzing}
          className={`btn-primary px-16 py-5 text-sm font-black uppercase tracking-[0.2em] flex flex-col items-center gap-1 mx-auto
            ${(!file && !pastedResumeText.trim()) || isAnalyzing ? "opacity-50 grayscale" : ""}`}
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
          <div className="mt-8 max-w-2xl mx-auto p-5 rounded-2xl border text-left flex items-start gap-4 transition-colors duration-150 relative bg-rose-500/10 border-rose-500/25 text-rose-700 dark:text-rose-300 shadow-sm">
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

              {(file || pastedResumeText.trim()) && (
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

            {/* Dismiss Button */}
            <button
              type="button"
              onClick={() => setError(null)}
              className="absolute top-4 right-4 text-zinc-500 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white p-1 rounded-lg hover:bg-zinc-200/60 dark:hover:bg-white/10 transition-colors duration-150 cursor-pointer"
              title="Dismiss error message"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Trust & How It Works */}
      <div className="mt-32 pt-16 border-t border-zinc-200 dark:border-white/10">
        <div className="text-center mb-16">
          <h3 className="text-2xl font-black font-display text-zinc-900 dark:text-white mb-4">
            How It Works
          </h3>
          <p className="text-zinc-600 dark:text-zinc-400 text-sm max-w-2xl mx-auto">
            Our AI engine reverse-engineers the Applicant Tracking
            Systems used by top Fortune 500 companies to give you a
            competitive edge.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8 relative">
          <div className="absolute top-1/2 left-0 w-full h-px bg-gradient-to-r from-transparent via-purple-600/20 to-transparent -z-10 hidden md:block"></div>

          <div className="flex flex-col items-center text-center p-6 bg-white dark:bg-[#111116] border border-zinc-200 dark:border-zinc-800 shadow-sm dark:shadow-none rounded-2xl relative z-10">
            <div className="w-12 h-12 rounded-full bg-purple-700/10 border border-purple-700/25 flex items-center justify-center mb-6 text-purple-800 dark:text-purple-400 font-black">
              1
            </div>
            <h4 className="text-zinc-950 dark:text-white font-bold mb-3 uppercase tracking-wider text-sm">
              Upload & Parse
            </h4>
            <p className="text-zinc-600 dark:text-zinc-400 text-xs leading-relaxed">
              Drop in your resume and an optional job description. Our
              engine parses your formatting just like Workday or
              Greenhouse.
            </p>
          </div>

          <div className="flex flex-col items-center text-center p-6 bg-white dark:bg-[#111116] border border-zinc-200 dark:border-zinc-800 shadow-sm dark:shadow-none rounded-2xl relative z-10">
            <div className="w-12 h-12 rounded-full bg-purple-700/10 border border-purple-700/25 flex items-center justify-center mb-6 text-purple-800 dark:text-purple-400 font-black">
              2
            </div>
            <h4 className="text-zinc-950 dark:text-white font-bold mb-3 uppercase tracking-wider text-sm">
              Deep AI Analysis
            </h4>
            <p className="text-zinc-600 dark:text-zinc-400 text-xs leading-relaxed">
              We scan for keyword density, structural integrity, and
              skill gaps using the latest Gemini models.
            </p>
          </div>

          <div className="flex flex-col items-center text-center p-6 bg-white dark:bg-[#111116] border border-zinc-200 dark:border-zinc-800 shadow-sm dark:shadow-none rounded-2xl relative z-10">
            <div className="w-12 h-12 rounded-full bg-purple-700/10 border border-purple-700/25 flex items-center justify-center mb-6 text-purple-800 dark:text-purple-400 font-black">
              3
            </div>
            <h4 className="text-zinc-950 dark:text-white font-bold mb-3 uppercase tracking-wider text-sm">
              Actionable Report
            </h4>
            <p className="text-zinc-600 dark:text-zinc-400 text-xs leading-relaxed">
              Get a visual dashboard with your ATS score, missing
              keywords, and ready-to-copy bullet point improvements.
            </p>
          </div>
        </div>

        <div className="mt-24 text-center">
          <p className="text-[10px] font-black tracking-[0.2em] text-zinc-500 uppercase mb-8">
            Built to beat top ATS platforms
          </p>
          <div className="flex flex-wrap justify-center items-center gap-8 md:gap-16 opacity-40 grayscale">
            <div className="text-lg font-black tracking-widest fill-current">
              WORKDAY
            </div>
            <div className="text-lg font-black tracking-widest fill-current">
              GREENHOUSE
            </div>
            <div className="text-lg font-black tracking-widest fill-current">
              LEVER
            </div>
            <div className="text-lg font-black tracking-widest fill-current">
              TALEOS
            </div>
          </div>
        </div>

        {/* Video Demo & Recruiter Appeal Section */}
        <div className="mt-32 border border-zinc-200 dark:border-zinc-800 rounded-3xl overflow-hidden relative bg-white dark:bg-[#111116]">
          <div className="p-8 md:p-16 text-center relative z-10">
            <a
              href="https://interviewcoach-969933961049.asia-southeast1.run.app"
              target="_blank"
              rel="noopener noreferrer"
              className="block max-w-4xl mx-auto mb-16 mt-8 relative group cursor-pointer"
            >
              <div className="relative bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 group-hover:border-violet-500/50 p-8 rounded-3xl overflow-hidden flex flex-col md:flex-row items-center justify-between gap-8 transition-all duration-300 shadow-sm">
                <div className="flex-1 text-left relative z-10">
                  <h4 className="text-xl md:text-3xl font-black text-zinc-950 dark:text-white uppercase tracking-tighter mb-2 flex items-center gap-3">
                    AI Interview Coach{" "}
                    <span className="bg-violet-500/15 text-violet-700 dark:text-violet-300 text-[10px] uppercase tracking-widest px-3 py-1 rounded-md border border-violet-500/30">
                      Partner
                    </span>
                  </h4>
                  <p className="text-zinc-600 dark:text-zinc-400 text-sm font-medium leading-relaxed max-w-xl">
                    Tested well against the ATS? Now master the human
                    interview. Engage with our immersive voice-based AI
                    recruiter to practice your answers in a real-world
                    simulation before the big day.
                  </p>
                </div>
                <div className="relative z-10">
                  <span className="btn-primary py-4 px-8 text-sm uppercase flex items-center justify-center gap-3 whitespace-nowrap transition-all">
                    <Zap className="h-5 w-5" /> Start Practice Interview
                  </span>
                </div>
              </div>
            </a>

            <button
              type="button"
              onClick={() => {
                window.scrollTo({ top: 0, behavior: "smooth" });
                applySampleDemo(false);
              }}
              className="btn-primary py-4 px-12 text-sm uppercase flex items-center justify-center gap-3 mx-auto cursor-pointer"
            >
              <Zap className="h-5 w-5" /> Try Live Demo Now
            </button>
            <p className="text-[10px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-widest mt-6">
              Private Stateless Processing • Executive ATS Intelligence
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
