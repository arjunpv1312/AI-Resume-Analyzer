import React from "react";
import { AlertCircle, FileText, Layers, ShieldCheck, Target, Upload, Zap } from "lucide-react";
import { GlassCard } from "./ScorecardPrimitives";
import { ROLE_PRESETS } from "../data/sampleResume";
import { LandingProfileSyncPanel } from "./LandingTrustSections";
import type { PortfolioVerificationState } from "./LandingWorkspace";

interface LandingResumeInputCardProps {
  currentTheme: string;
  file: File | null;
  setFile: React.Dispatch<React.SetStateAction<File | null>>;
  resumeInputMode: "file" | "paste";
  setResumeInputMode: React.Dispatch<React.SetStateAction<"file" | "paste">>;
  pastedResumeText: string;
  setPastedResumeText: React.Dispatch<React.SetStateAction<string>>;
  getRootProps: () => any;
  getInputProps: () => any;
  isDragActive: boolean;
  isDragReject: boolean;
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
  onApplySampleDemo: (includeLinkedInData: boolean) => void;
  onVerifyLinkedInTrust: (customUrl?: string, customData?: string) => void;
  onVerifyPortfolioLink: (customUrl?: string) => void;
  onOpenConnectLinkedInModal: () => void;
  onOpenLinkedInVerificationModal: () => void;
}

export const LandingResumeInputCard: React.FC<LandingResumeInputCardProps> = ({
  currentTheme,
  file,
  setFile,
  resumeInputMode,
  setResumeInputMode,
  pastedResumeText,
  setPastedResumeText,
  getRootProps,
  getInputProps,
  isDragActive,
  isDragReject,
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
  onApplySampleDemo,
  onVerifyLinkedInTrust,
  onVerifyPortfolioLink,
  onOpenConnectLinkedInModal,
  onOpenLinkedInVerificationModal,
}) => (
  <GlassCard delay={0.1}>
    <div className="flex items-center justify-between gap-2 mb-5">
      <h3 className="text-sm font-black text-zinc-950 dark:text-white uppercase tracking-widest flex items-center gap-2">
        <Layers className="h-4 w-4 text-purple-800 dark:text-purple-400" />
        Resume Input
      </h3>
      <div className="flex items-center p-1 bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl text-[11px] font-bold">
        <button
          type="button"
          aria-pressed={resumeInputMode === "file"}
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
          aria-pressed={resumeInputMode === "paste"}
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
          aria-label="Paste plain-text resume"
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
            {pastedResumeText.trim()
              ? `${pastedResumeText.trim().length} chars`
              : "Ready for text input"}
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
                {isDragReject ? "Unsupported Format" : "Drop Resume PDF, DOCX, or TXT"}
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
          onApplySampleDemo(true);
        }}
        className="text-[10px] font-black text-violet-700 dark:text-violet-400 hover:text-violet-900 dark:hover:text-violet-300 uppercase tracking-widest bg-violet-500/10 hover:bg-violet-500/20 px-4 py-2 rounded-lg transition-all border border-violet-500/30 hover:border-violet-500/50 cursor-pointer"
      >
        Use Sample Resume & Job Description
      </button>
    </div>

    <LandingProfileSyncPanel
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
      onVerifyLinkedInTrust={onVerifyLinkedInTrust}
      onVerifyPortfolioLink={onVerifyPortfolioLink}
      onOpenConnectLinkedInModal={onOpenConnectLinkedInModal}
      onOpenLinkedInVerificationModal={onOpenLinkedInVerificationModal}
    />
  </GlassCard>
);

interface LandingJobDescriptionCardProps {
  jobDescription: string;
  setJobDescription: React.Dispatch<React.SetStateAction<string>>;
}

export const LandingJobDescriptionCard: React.FC<LandingJobDescriptionCardProps> = ({
  jobDescription,
  setJobDescription,
}) => (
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
        aria-label="Target job description"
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
        {jobDescription.length > 0 ? `${jobDescription.length} chars` : "Optional Context"}
      </div>
    </div>
  </GlassCard>
);
