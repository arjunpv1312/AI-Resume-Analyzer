import React from "react";
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  Edit3,
  Eye,
  FileCheck,
  FileText,
  Flame,
  Layers,
  RefreshCcw,
  RotateCcw,
  Wand2,
  X,
} from "lucide-react";
import type { AtsResumeData } from "../utils/docxExport";
import type { AtsBuilderTemplateStyle } from "../utils/pdfExport";
import type { BulletImprovementResult } from "../utils/resumeBuilderFallbacks";

export type ResumeBuilderTabId = "pdf" | "heatmap" | "preview" | "editor" | "export";

interface ResumeBuilderHeaderProps {
  activeScore: number;
  scoreDelta: number;
  isCalculating: boolean;
  keywordCoveragePct: number;
  bulletQualityScore: number;
  appliedNotification: string | null;
  undoCount: number;
  hasResumeData: boolean;
  isDownloadingDocx: boolean;
  docxDownloaded: boolean;
  isDownloadingPdf: boolean;
  onUndo: () => void;
  onDownloadDocx: () => void;
  onDownloadPdf: () => void;
  onClose: () => void;
}

export const ResumeBuilderHeader: React.FC<ResumeBuilderHeaderProps> = ({
  activeScore,
  scoreDelta,
  isCalculating,
  keywordCoveragePct,
  bulletQualityScore,
  appliedNotification,
  undoCount,
  hasResumeData,
  isDownloadingDocx,
  docxDownloaded,
  isDownloadingPdf,
  onUndo,
  onDownloadDocx,
  onDownloadPdf,
  onClose,
}) => (
  <div className="px-5 py-3.5 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#09090b] flex flex-wrap items-center justify-between gap-4 shrink-0">
    <div className="flex items-center gap-3 min-w-0">
      <div className="p-2 rounded-xl bg-violet-50 dark:bg-violet-950/50 border border-violet-200 dark:border-violet-800/60 text-violet-700 dark:text-violet-400 shrink-0">
        <Wand2 className="w-5 h-5" />
      </div>
      <div className="min-w-0">
        <div className="flex items-center gap-2.5 flex-wrap">
          <h3
            id="resume-builder-modal-title"
            className="text-base font-bold font-display text-zinc-950 dark:text-white whitespace-nowrap"
          >
            ATS Resume Studio & Gap Copilot
          </h3>
          <span className="text-xs text-zinc-500 dark:text-zinc-400 hidden sm:inline">
            1-Column ATS Verified · Live Auto-Rescoring
          </span>
        </div>
        {appliedNotification && (
          <p
            role="status"
            aria-live="polite"
            className="text-xs text-violet-700 dark:text-violet-400 font-medium flex items-center gap-1 mt-0.5"
          >
            <CheckCircle2 className="w-3.5 h-3.5" /> {appliedNotification}
          </p>
        )}
      </div>
    </div>

    <div className="flex items-center gap-3 flex-wrap">
      <div className="flex items-center gap-4 px-3.5 py-1.5 rounded-xl bg-white dark:bg-[#16161d] border border-zinc-200 dark:border-zinc-800 text-xs">
        <div className="flex items-center gap-1.5">
          <span className="text-zinc-500 dark:text-zinc-400">ATS Score</span>
          <span className="font-mono font-bold tabular-nums text-zinc-950 dark:text-white text-sm">
            {activeScore}%
          </span>
          {scoreDelta !== 0 && (
            <span
              className={`font-mono font-semibold tabular-nums text-[11px] ${
                scoreDelta > 0
                  ? "text-violet-700 dark:text-violet-400"
                  : "text-rose-700 dark:text-rose-400"
              }`}
            >
              {scoreDelta > 0 ? `+${scoreDelta}` : scoreDelta}
            </span>
          )}
          {isCalculating && (
            <RefreshCcw className="w-3 h-3 text-violet-600 dark:text-violet-400 animate-spin" />
          )}
        </div>

        <span className="h-3.5 w-px bg-zinc-200 dark:bg-zinc-700" aria-hidden="true" />

        <div className="hidden md:flex items-center gap-1.5">
          <span className="text-zinc-500 dark:text-zinc-400">Keywords</span>
          <span className="font-mono font-bold tabular-nums text-violet-700 dark:text-violet-300">
            {keywordCoveragePct}%
          </span>
        </div>

        <span className="h-3.5 w-px bg-zinc-200 dark:bg-zinc-700 hidden md:block" aria-hidden="true" />

        <div className="hidden md:flex items-center gap-1.5">
          <span className="text-zinc-500 dark:text-zinc-400">Quantified</span>
          <span className="font-mono font-bold tabular-nums text-purple-700 dark:text-purple-300">
            {bulletQualityScore}%
          </span>
        </div>
      </div>

      {undoCount > 0 && (
        <button
          type="button"
          onClick={onUndo}
          className="px-3 py-2 rounded-xl bg-white dark:bg-[#16161d] hover:bg-zinc-100 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Undo ({undoCount})</span>
        </button>
      )}

      {hasResumeData && (
        <>
          <button
            type="button"
            onClick={onDownloadDocx}
            disabled={isDownloadingDocx}
            className="px-3.5 py-2 rounded-xl bg-white dark:bg-[#16161d] hover:bg-zinc-100 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 disabled:opacity-50 text-zinc-950 dark:text-white font-semibold text-xs transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            {isDownloadingDocx ? (
              <RefreshCcw className="w-3.5 h-3.5 animate-spin" />
            ) : docxDownloaded ? (
              <Check className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" />
            ) : (
              <Download className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
            )}
            <span>{docxDownloaded ? "DOCX Saved" : "DOCX"}</span>
          </button>

          <button
            type="button"
            onClick={onDownloadPdf}
            disabled={isDownloadingPdf}
            className="px-3.5 py-2 rounded-xl bg-violet-700 hover:bg-violet-600 disabled:opacity-50 text-white font-semibold text-xs transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            {isDownloadingPdf ? (
              <RefreshCcw className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <FileText className="w-3.5 h-3.5" />
            )}
            <span>Download PDF</span>
          </button>
        </>
      )}

      <button
        type="button"
        onClick={onClose}
        className="p-2 rounded-xl text-zinc-500 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-200/70 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
        title="Close Studio"
        aria-label="Close ATS Resume Studio"
      >
        <X className="w-5 h-5" />
      </button>
    </div>
  </div>
);

interface ResumeBuilderBulletImproverStripProps {
  resumeData: AtsResumeData | null;
  isOpen: boolean;
  selectedExpKey: string;
  isImprovingBullet: boolean;
  bulletImprovementResult: BulletImprovementResult | null;
  onToggleOpen: () => void;
  onChangeSelectedExpKey: (value: string) => void;
  onExecuteImprove: () => void;
  onApplyImprovedBullet: (newBullet: string) => void;
}

export const ResumeBuilderBulletImproverStrip: React.FC<
  ResumeBuilderBulletImproverStripProps
> = ({
  resumeData,
  isOpen,
  selectedExpKey,
  isImprovingBullet,
  bulletImprovementResult,
  onToggleOpen,
  onChangeSelectedExpKey,
  onExecuteImprove,
  onApplyImprovedBullet,
}) => (
  <div className="border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111116] shrink-0">
    <button
      type="button"
      aria-expanded={isOpen}
      onClick={onToggleOpen}
      className="w-full px-3.5 py-2 flex items-center justify-between text-xs font-semibold text-violet-700 dark:text-violet-300 hover:bg-zinc-50 dark:hover:bg-[#16161d] transition-colors cursor-pointer"
    >
      <span className="flex items-center gap-2">
        <Wand2 className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" />
        Targeted Bullet XYZ Metric Enhancer
      </span>
      {isOpen ? (
        <ChevronUp className="w-3.5 h-3.5 text-zinc-400" />
      ) : (
        <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
      )}
    </button>

    {isOpen && (
      <div className="p-3.5 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#09090b] space-y-2.5">
        <label htmlFor="bullet-enhancer-select" className="sr-only">
          Select experience bullet to rewrite with metrics
        </label>
        <select
          id="bullet-enhancer-select"
          value={selectedExpKey}
          onChange={(e) => onChangeSelectedExpKey(e.target.value)}
          className="w-full bg-white dark:bg-[#111116] border border-zinc-300 dark:border-zinc-700 rounded-lg p-2 text-xs text-zinc-950 dark:text-white outline-none focus:border-violet-600"
        >
          {resumeData?.experience?.flatMap((exp, expIdx) =>
            exp.bulletPoints?.map((bp, bpIdx) => (
              <option
                key={`bullet-opt-${exp.id || expIdx}-${bpIdx}`}
                value={`${exp.id || `exp_${expIdx}`}:${bpIdx}`}
              >
                {exp.company} ({exp.position}): "{bp.slice(0, 50)}..."
              </option>
            )) || []
          )}
        </select>

        <button
          type="button"
          onClick={onExecuteImprove}
          disabled={isImprovingBullet || !selectedExpKey}
          className="w-full py-2 px-3 rounded-lg bg-violet-700 hover:bg-violet-600 disabled:opacity-40 text-white font-semibold text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer"
        >
          {isImprovingBullet ? (
            <>
              <RefreshCcw className="w-3.5 h-3.5 animate-spin" />
              <span>Injecting Quantified XYZ Metrics...</span>
            </>
          ) : (
            <>
              <Wand2 className="w-3.5 h-3.5" />
              <span>Rewrite Selected Bullet with Metrics</span>
            </>
          )}
        </button>

        {bulletImprovementResult && (
          <div className="p-3 rounded-xl bg-white dark:bg-[#111116] border border-violet-300 dark:border-violet-700/60 space-y-2">
            <p className="text-xs text-zinc-950 dark:text-white leading-relaxed">
              {bulletImprovementResult.improvedBullet}
            </p>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                {bulletImprovementResult.explanation}
              </span>
              <button
                type="button"
                onClick={() => onApplyImprovedBullet(bulletImprovementResult.improvedBullet)}
                className="px-3 py-1 rounded-lg bg-violet-700 hover:bg-violet-600 text-white font-semibold text-xs shrink-0 cursor-pointer"
              >
                Apply
              </button>
            </div>
          </div>
        )}
      </div>
    )}
  </div>
);

interface ResumeBuilderTabBarProps {
  activeTab: ResumeBuilderTabId;
  missingKeywordsCount: number;
  templateStyle: AtsBuilderTemplateStyle;
  onSelectTab: (tab: ResumeBuilderTabId) => void;
  onChangeTemplateStyle: (style: AtsBuilderTemplateStyle) => void;
}

export const ResumeBuilderTabBar: React.FC<ResumeBuilderTabBarProps> = ({
  activeTab,
  missingKeywordsCount,
  templateStyle,
  onSelectTab,
  onChangeTemplateStyle,
}) => (
  <div className="px-4 py-2.5 border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111116] flex flex-wrap items-center justify-between gap-2 shrink-0">
    <div
      role="tablist"
      aria-label="Resume studio workspace views"
      className="flex items-center gap-1 bg-zinc-100 dark:bg-[#16161d] p-1 rounded-xl border border-zinc-200 dark:border-zinc-800 overflow-x-auto"
    >
      <button
        type="button"
        role="tab"
        aria-selected={activeTab === "pdf"}
        onClick={() => onSelectTab("pdf")}
        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
          activeTab === "pdf"
            ? "bg-violet-600 text-white shadow-sm"
            : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white"
        }`}
      >
        <FileCheck className="w-3.5 h-3.5" /> Live PDF
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={activeTab === "heatmap"}
        onClick={() => onSelectTab("heatmap")}
        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
          activeTab === "heatmap"
            ? "bg-violet-600 text-white shadow-sm"
            : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white"
        }`}
      >
        <Flame className="w-3.5 h-3.5" /> JD Gap Heatmap
        {missingKeywordsCount > 0 && (
          <span className="font-mono text-[10px] opacity-90 tabular-nums">
            ({missingKeywordsCount})
          </span>
        )}
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={activeTab === "preview"}
        onClick={() => onSelectTab("preview")}
        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
          activeTab === "preview"
            ? "bg-violet-600 text-white shadow-sm"
            : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white"
        }`}
      >
        <Eye className="w-3.5 h-3.5" /> HTML View
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={activeTab === "editor"}
        onClick={() => onSelectTab("editor")}
        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
          activeTab === "editor"
            ? "bg-violet-600 text-white shadow-sm"
            : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white"
        }`}
      >
        <Edit3 className="w-3.5 h-3.5" /> Section Editor
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={activeTab === "export"}
        onClick={() => onSelectTab("export")}
        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
          activeTab === "export"
            ? "bg-violet-600 text-white shadow-sm"
            : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white"
        }`}
      >
        <Download className="w-3.5 h-3.5" /> Export
      </button>
    </div>

    <div className="flex items-center gap-1.5 text-[11px]">
      <Layers className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" />
      <select
        aria-label="Select ATS layout preset"
        value={templateStyle}
        onChange={(e) => onChangeTemplateStyle(e.target.value as AtsBuilderTemplateStyle)}
        className="bg-zinc-50 dark:bg-[#16161d] border border-zinc-200 dark:border-zinc-700 rounded-lg px-2.5 py-1 text-xs text-zinc-900 dark:text-zinc-100 font-medium outline-none focus:border-violet-500 cursor-pointer"
        title="Select ATS layout preset"
      >
        <option value="classic-executive">Classic Executive</option>
        <option value="modern-minimalist">Modern Minimalist</option>
        <option value="compact-technical">Compact Technical</option>
      </select>
    </div>
  </div>
);
