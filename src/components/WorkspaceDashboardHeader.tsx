import React, { useState } from "react";
import {
  BrainCircuit,
  Briefcase,
  Camera,
  Info,
  Layers,
  RefreshCw,
  ShieldCheck,
  Terminal,
  Wand2,
  X,
} from "lucide-react";
import { ExportMenuDropdown } from "./StudioHeaderNav";
import { ResumeHealthGauge } from "./ResumeHealthGauge";
import {
  PriorityNextActionsStrip,
  buildPriorityNextActions,
  type PriorityNextActionItem,
} from "./PriorityNextActionsStrip";
import type { AnalysisHistoryItem } from "./SessionHistoryDrawer";
import type { AnalysisResult } from "../types";

export { buildPriorityNextActions, type PriorityNextActionItem };

export interface WorkspaceDashboardHeaderProps {
  result: AnalysisResult;
  file: File | null;
  history: AnalysisHistoryItem[];
  activeVersionId: string | null;
  hasLinkedInConnected: boolean;
  linkedInTrustScore: number | null;
  isExecutiveMode: boolean;
  isExportMenuOpen: boolean;
  onSelectScorecardSection: (sectionId: string, block: ScrollLogicalPosition) => void;
  onOpenConnectLinkedInModal: () => void;
  onSwitchActiveVersion: (versionId: string) => void;
  onTakeSnapshot: (draftName: string) => void;
  onOpenCompareDrafts: (ids: string[]) => void;
  onOpenResumeBuilder: () => void;
  onToggleExecutiveMode: () => void;
  onOpenTraceDrawer: () => void;
  onToggleExportMenu: () => void;
  onCloseExportMenu: () => void;
  onOpenPdfPreview: () => void;
  onPrintFullReport: () => void;
  onExportExcel: () => void;
  onExportCsv: () => void;
  onResetAnalysis: () => void;
  onFixInCopilot: (prompt: string) => void;
}

export const WorkspaceDashboardHeader: React.FC<WorkspaceDashboardHeaderProps> = ({
  result,
  file,
  history,
  activeVersionId,
  hasLinkedInConnected,
  linkedInTrustScore,
  isExecutiveMode,
  isExportMenuOpen,
  onSelectScorecardSection,
  onOpenConnectLinkedInModal,
  onSwitchActiveVersion,
  onTakeSnapshot,
  onOpenCompareDrafts,
  onOpenResumeBuilder,
  onToggleExecutiveMode,
  onOpenTraceDrawer,
  onToggleExportMenu,
  onCloseExportMenu,
  onOpenPdfPreview,
  onPrintFullReport,
  onExportExcel,
  onExportCsv,
  onResetAnalysis,
  onFixInCopilot,
}) => {
  const [isSavingDraftInline, setIsSavingDraftInline] = useState(false);
  const [draftNameInput, setDraftNameInput] = useState("");

  const actions = buildPriorityNextActions(result);

  return (
    <>
      {/* OCR Scanned Document Notice Banner */}
      {(result.atsMetadata?.ocrUsed || result.atsMetadata?.isScannedPdf) && (
        <div className="bg-rose-500/10 border border-rose-500/35 p-4 rounded-2xl flex items-start gap-4 shadow-sm animate-fadeIn mb-6">
          <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/35 shrink-0">
            <Camera className="w-5 h-5 text-rose-600 dark:text-rose-400" />
          </div>
          <div className="space-y-1">
            <h4 className="text-xs font-black text-rose-700 dark:text-rose-300 uppercase tracking-widest flex items-center gap-2">
              Scanned Document / Image PDF Parsed via Tesseract.js OCR
            </h4>
            <p className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed">
              We detected a scanned image-based PDF. Text was extracted using onboard Tesseract OCR.
              Standard ATS scanners heavily penalize non-selectable text. For maximum compatibility and score, re-export your resume as a text-native PDF or DOCX format.
            </p>
          </div>
        </div>
      )}

      {/* Studio Header & Toolbar */}
      <div className="flex flex-col gap-6">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-3xl font-black font-display text-zinc-950 dark:text-white tracking-tight">
                Executive Summary
              </h2>
              <span className="px-3 py-1 rounded-lg bg-purple-50 dark:bg-purple-950/60 border border-purple-200 dark:border-purple-800 text-purple-800 dark:text-purple-300 text-xs font-black tabular-nums">
                {result.overallScore}% Overall Fit
              </span>
              {hasLinkedInConnected ? (
                <button
                  type="button"
                  onClick={() => onSelectScorecardSection("linkedin-network", "center")}
                  className="px-3 py-1 rounded-xl bg-purple-700/15 hover:bg-purple-700/25 border border-purple-700/35 text-purple-900 dark:text-purple-300 text-xs font-bold flex items-center gap-1.5 transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0"
                  title="LinkedIn connected — click to inspect verification and match status"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-purple-800 dark:text-purple-400" />
                  <span>Verified Trust</span>
                  <span aria-hidden="true" className="text-purple-700/60">·</span>
                  <span className="font-mono font-extrabold tabular-nums text-zinc-950 dark:text-white">
                    {linkedInTrustScore !== null ? `${linkedInTrustScore}%` : "Synced"}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onOpenConnectLinkedInModal}
                  className="px-3 py-1 rounded-xl bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 text-xs font-bold flex items-center gap-1.5 transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0"
                  title="No LinkedIn profile attached — excluded from your score with zero penalty"
                >
                  <Info className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" />
                  <span>LinkedIn: Missing · Connect (Optional)</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => onSelectScorecardSection("why-this-score-section", "start")}
                className="px-3 py-1 rounded-xl bg-[#4c1d95]/10 hover:bg-[#4c1d95]/20 border border-[#4c1d95]/30 text-[#4c1d95] dark:text-purple-300 text-xs font-bold flex items-center gap-1.5 transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0"
                title="See plain-English reasons explaining every point of your score"
              >
                <BrainCircuit className="w-3.5 h-3.5" />
                <span>Why This Score?</span>
              </button>
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 no-print">
                <Layers className="w-3.5 h-3.5 text-violet-700 dark:text-violet-400 shrink-0" />
                {history.length > 0 && (
                  <select
                    value={activeVersionId || (history[0]?.id ?? "")}
                    onChange={(e) => onSwitchActiveVersion(e.target.value)}
                    aria-label="Select resume draft version"
                    className="bg-transparent text-xs font-bold text-zinc-900 dark:text-zinc-100 focus:outline-none cursor-pointer max-w-[130px] truncate"
                  >
                    {history.map((ver, idx) => (
                      <option
                        key={`hdr-ver-${ver.id || idx}-${idx}`}
                        value={ver.id}
                        className="bg-white dark:bg-zinc-950 text-zinc-950 dark:text-white"
                      >
                        {ver.versionName || `Draft ${history.length - idx}`} ({ver.result?.overallScore || 0}%)
                      </option>
                    ))}
                  </select>
                )}
                {isSavingDraftInline ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      onTakeSnapshot(draftNameInput || `Draft ${history.length + 1}`);
                      setIsSavingDraftInline(false);
                      setDraftNameInput("");
                    }}
                    className="flex items-center gap-1"
                  >
                    <input
                      type="text"
                      autoFocus
                      aria-label="Draft name"
                      value={draftNameInput}
                      onChange={(e) => setDraftNameInput(e.target.value)}
                      placeholder={`Draft ${history.length + 1}`}
                      className="w-24 px-2 py-0.5 rounded-md bg-white dark:bg-[#09090b] border border-violet-400 text-[11px] font-semibold text-zinc-900 dark:text-white focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="px-2 py-0.5 rounded-md bg-[#4c1d95] text-white text-[10px] font-bold cursor-pointer"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      aria-label="Cancel saving draft"
                      onClick={() => {
                        setIsSavingDraftInline(false);
                        setDraftNameInput("");
                      }}
                      className="p-0.5 text-zinc-500 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </form>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setDraftNameInput(`Draft ${history.length + 1}`);
                      setIsSavingDraftInline(true);
                    }}
                    className="px-2 py-0.5 rounded-lg bg-white dark:bg-[#16161d] hover:bg-violet-500/10 border border-zinc-200 dark:border-zinc-700 text-[11px] font-bold text-violet-800 dark:text-violet-300 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    + Save Draft
                  </button>
                )}
                {history.length >= 2 && (
                  <button
                    type="button"
                    onClick={() => onOpenCompareDrafts([history[1].id, history[0].id])}
                    className="px-2 py-0.5 rounded-lg bg-violet-600/15 hover:bg-violet-600/25 border border-violet-500/30 text-[11px] font-bold text-violet-800 dark:text-violet-300 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Compare Drafts
                  </button>
                )}
              </div>
            </div>
            <p className="text-zinc-500 dark:text-zinc-400 text-xs font-semibold mt-1.5 flex items-center gap-2">
              <span>
                Analyzing:{" "}
                <strong className="text-zinc-800 dark:text-zinc-200">
                  {file?.name ||
                    history.find((h) => h.id === activeVersionId)?.fileName ||
                    "Candidate Resume"}
                </strong>
              </span>
              <span>•</span>
              <span>
                Target:{" "}
                <strong className="text-zinc-800 dark:text-zinc-200">
                  {result.careerPath?.topRole || "Executive Leadership"}
                </strong>
              </span>
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap no-print">
            <button
              type="button"
              onClick={onOpenResumeBuilder}
              className="px-4 py-2.5 rounded-xl bg-[#4c1d95] hover:bg-[#7e22ce] text-white font-bold text-xs transition-colors duration-150 flex items-center gap-2 shadow-sm cursor-pointer whitespace-nowrap shrink-0"
            >
              <Wand2 className="h-4 w-4" />
              <span>ATS Builder & Coach</span>
            </button>

            <button
              type="button"
              aria-pressed={isExecutiveMode}
              onClick={onToggleExecutiveMode}
              className={`px-4 py-2.5 rounded-xl border text-xs font-bold transition-colors duration-150 flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 ${
                isExecutiveMode
                  ? "bg-[#7e22ce] text-white border-[#7e22ce] shadow-sm"
                  : "bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800"
              }`}
            >
              <Briefcase className="h-4 w-4" />
              <span>{isExecutiveMode ? "Brief Active" : "Executive Brief"}</span>
            </button>

            <button
              type="button"
              onClick={onOpenTraceDrawer}
              className="px-3.5 py-2.5 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-xs font-bold transition-colors duration-150 flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
              title="Inspect execution telemetry, BM25/Dijkstra complexity, and SHA-256 verification"
            >
              <Terminal className="h-4 w-4 text-[#7e22ce] dark:text-purple-400" />
              <span>Engine Trace</span>
            </button>

            {/* Unified Export Menu */}
            <ExportMenuDropdown
              isOpen={isExportMenuOpen}
              onToggle={onToggleExportMenu}
              onClose={onCloseExportMenu}
              result={result}
              onOpenPdfPreview={onOpenPdfPreview}
              onPrintFullReport={onPrintFullReport}
              onExportExcel={onExportExcel}
              onExportCsv={onExportCsv}
            />

            <button
              type="button"
              onClick={onResetAnalysis}
              aria-label="New Analysis"
              className="p-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors duration-150 cursor-pointer shrink-0"
              title="New Analysis"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Prominent Resume Health Score Indicator (formattingScore + bulletPointQualityScore) */}
        <ResumeHealthGauge
          result={result}
          activeVersionId={activeVersionId}
          historyCount={history.length}
          onOpenBuilder={onOpenResumeBuilder}
          onInspectReasons={() => onSelectScorecardSection("why-this-score-section", "start")}
        />

        {/* Priority Next-Best-Actions Strip */}
        <PriorityNextActionsStrip
          actions={actions}
          onOpenResumeBuilder={onOpenResumeBuilder}
          onFixInCopilot={onFixInCopilot}
        />
      </div>
    </>
  );
};
