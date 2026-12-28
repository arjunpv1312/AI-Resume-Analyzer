import React, { useState, useMemo, useRef, useEffect } from "react";
import {
  FileText,
  Copy,
  Check,
  Printer,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Eye,
  Wand2,
} from "lucide-react";
import { AnalysisResult } from "../types";
import { ResumeQuickFixToolbar, FormattingFixesState } from "./ResumeQuickFixToolbar";
import { ResumeCanvasStage } from "./ResumeCanvasStage";
import {
  applyCanvasFormattingFixes,
  buildCanvasRawResumeText,
} from "../utils/resumeCanvasFormatter";

interface ResumeCanvasTabProps {
  result: AnalysisResult;
  file: File | null;
  onOpenBuilder?: () => void;
  onPrint?: () => void;
  onPreviewPdf?: () => void;
}

export const ResumeCanvasTab: React.FC<ResumeCanvasTabProps> = ({
  result,
  file,
  onOpenBuilder,
  onPrint,
  onPreviewPdf,
}) => {
  const [copied, setCopied] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(100);
  const [showKeywordHeatmap, setShowKeywordHeatmap] = useState(true);

  const [fixes, setFixes] = useState<FormattingFixesState>({
    standardizeMargins: false,
    removeComplexTables: false,
    convertToStandardFont: false,
    standardizeHeaders: false,
    selectedFont: "Inter",
  });
  const [quickFixToast, setQuickFixToast] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const showToast = (message: string) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setQuickFixToast(message);
    toastTimerRef.current = setTimeout(() => setQuickFixToast(null), 3500);
  };

  const handleToggleFix = (key: keyof Omit<FormattingFixesState, "selectedFont">) => {
    setFixes((prev) => {
      const nextVal = !prev[key];
      const updated = { ...prev, [key]: nextVal };
      if (nextVal) {
        if (key === "standardizeMargins") {
          showToast("✓ Margins standardized: 1.0\" ATS uniform margin coordinates applied");
        } else if (key === "removeComplexTables") {
          showToast("✓ Tables removed: Converted multi-column & pipe tables to linear ATS bullets");
        } else if (key === "convertToStandardFont") {
          showToast(`✓ Font converted: Switched to ATS-standard ${prev.selectedFont} typography`);
        } else if (key === "standardizeHeaders") {
          showToast("✓ Section headers standardized to universal ATS keywords");
        }
      } else {
        showToast(`Reverted ${key} to original uploaded state`);
      }
      return updated;
    });
  };

  const handleSelectFont = (font: "Inter" | "Arial" | "Calibri" | "Georgia") => {
    setFixes((prev) => ({
      ...prev,
      selectedFont: font,
      convertToStandardFont: true,
    }));
    showToast(`✓ Font converted: Switched to ATS-standard ${font} typography`);
  };

  const handleApplyAllFixes = () => {
    setFixes({
      standardizeMargins: true,
      removeComplexTables: true,
      convertToStandardFont: true,
      standardizeHeaders: true,
      selectedFont: "Inter",
    });
    showToast("✓ All ATS formatting fixes applied: Margins, tables, fonts & headers standardized.");
  };

  const handleResetFixes = () => {
    setFixes({
      standardizeMargins: false,
      removeComplexTables: false,
      convertToStandardFont: false,
      standardizeHeaders: false,
      selectedFont: "Inter",
    });
    showToast("Formatting reset to raw document state");
  };

  const baseFormattingScore =
    result.formattingHealthScore || result.atsAnalysis?.formattingScore || 82;

  const effectiveFormattingScore = useMemo(() => {
    let bonus = 0;
    if (fixes.standardizeMargins) bonus += 7;
    if (fixes.removeComplexTables) bonus += 8;
    if (fixes.convertToStandardFont) bonus += 6;
    if (fixes.standardizeHeaders) bonus += 4;
    return Math.min(100, baseFormattingScore + bonus);
  }, [baseFormattingScore, fixes]);

  const rawResumeText = useMemo(() => buildCanvasRawResumeText(result), [result]);

  const resumeText = useMemo(
    () =>
      applyCanvasFormattingFixes(rawResumeText, {
        removeComplexTables: fixes.removeComplexTables,
        standardizeHeaders: fixes.standardizeHeaders,
      }),
    [rawResumeText, fixes.removeComplexTables, fixes.standardizeHeaders]
  );

  const wordCount = useMemo(
    () => resumeText.trim().split(/\s+/).filter(Boolean).length,
    [resumeText]
  );

  const readingTime = useMemo(() => Math.max(1, Math.ceil(wordCount / 220)), [wordCount]);

  const handleCopy = () => {
    navigator.clipboard?.writeText(resumeText).catch(() => {});
    setCopied(true);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Workspace Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-white dark:bg-[#111116] border border-zinc-200 dark:border-zinc-800 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-violet-50 dark:bg-violet-950/50 border border-violet-200 dark:border-violet-800/60 flex items-center justify-center text-violet-700 dark:text-violet-400">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-black text-zinc-950 dark:text-white flex items-center gap-2 flex-wrap">
              <span>Resume Canvas</span>
              <span className="text-xs font-mono font-semibold text-violet-700 dark:text-violet-400">
                · {file ? file.name : "Active Brief"}
              </span>
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 font-medium tabular-nums">
              {wordCount} words · ~{readingTime} min recruiter read · {result.atsAnalysis.formattingScore}% ATS Parsable
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Zoom Controls */}
          <div className="flex items-center bg-zinc-100 dark:bg-[#09090b] rounded-xl p-1 border border-zinc-200 dark:border-zinc-800">
            <button
              type="button"
              onClick={() => setZoomLevel((z) => Math.max(75, z - 10))}
              className="p-1.5 rounded-lg text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white hover:bg-white dark:hover:bg-zinc-800 transition-all cursor-pointer"
              title="Zoom out"
              aria-label="Zoom out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="text-[11px] font-bold px-2 text-zinc-700 dark:text-zinc-300 min-w-[42px] text-center tabular-nums">
              {zoomLevel}%
            </span>
            <button
              type="button"
              onClick={() => setZoomLevel((z) => Math.min(130, z + 10))}
              className="p-1.5 rounded-lg text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white hover:bg-white dark:hover:bg-zinc-800 transition-all cursor-pointer"
              title="Zoom in"
              aria-label="Zoom in"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setZoomLevel(100)}
              className="p-1.5 rounded-lg text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white hover:bg-white dark:hover:bg-zinc-800 transition-all cursor-pointer"
              title="Reset zoom"
              aria-label="Reset zoom"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Keyword Heatmap Toggle */}
          <button
            type="button"
            aria-pressed={showKeywordHeatmap}
            onClick={() => setShowKeywordHeatmap(!showKeywordHeatmap)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              showKeywordHeatmap
                ? "bg-violet-50 dark:bg-violet-950/50 text-violet-700 dark:text-violet-300 border border-violet-200 dark:border-violet-800"
                : "bg-zinc-100 dark:bg-[#16161d] text-zinc-600 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-800"
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Keyword Heatmap</span>
          </button>

          {/* Copy */}
          <button
            type="button"
            onClick={handleCopy}
            className="px-3 py-1.5 rounded-xl bg-zinc-100 dark:bg-[#16161d] hover:bg-zinc-200 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            <span>{copied ? "Copied" : "Copy"}</span>
          </button>

          {/* PDF Preview */}
          {onPreviewPdf && (
            <button
              type="button"
              onClick={onPreviewPdf}
              className="px-3 py-1.5 rounded-xl bg-purple-50 dark:bg-purple-950/40 hover:bg-purple-100 dark:hover:bg-purple-900/50 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
              title="Preview and customize PDF report sections"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>PDF Preview</span>
            </button>
          )}

          {onPrint && (
            <button
              type="button"
              onClick={onPrint}
              className="px-3 py-1.5 rounded-xl bg-zinc-100 dark:bg-[#16161d] hover:bg-zinc-200 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-zinc-400" />
              <span>Quick Print</span>
            </button>
          )}

          {onOpenBuilder && (
            <button
              type="button"
              onClick={onOpenBuilder}
              className="px-3.5 py-1.5 rounded-xl bg-violet-700 hover:bg-violet-600 text-white text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              <Wand2 className="w-3.5 h-3.5" />
              <span>Edit in Builder</span>
            </button>
          )}
        </div>
      </div>

      {/* Floating Quick Fix Toolbar */}
      <ResumeQuickFixToolbar
        fixes={fixes}
        onToggleFix={handleToggleFix}
        onSelectFont={handleSelectFont}
        onApplyAll={handleApplyAllFixes}
        onReset={handleResetFixes}
        baseFormattingScore={baseFormattingScore}
        effectiveFormattingScore={effectiveFormattingScore}
        activeToastMessage={quickFixToast}
      />

      {/* Document Stage */}
      <ResumeCanvasStage
        result={result}
        file={file}
        resumeText={resumeText}
        zoomLevel={zoomLevel}
        fixes={fixes}
        showKeywordHeatmap={showKeywordHeatmap}
      />
    </div>
  );
};
