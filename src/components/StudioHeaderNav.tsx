import React, { useEffect, useRef } from "react";
import {
  BookOpen,
  ChevronDown,
  Download,
  FileText,
  Layers,
  Moon,
  Printer,
  Sun,
  Wand2,
} from "lucide-react";
import type { AnalysisResult } from "../types";

export interface StudioHeaderNavProps {
  currentTheme: string;
  onThemeChange: (theme: "canva-light" | "figma-dark") => void;
  hasResult: boolean;
  historyCount: number;
  isHistoryOpen: boolean;
  onResetWorkspace: () => void;
  onOpenBuilder: () => void;
  onOpenGuide: () => void;
  onToggleHistory: () => void;
}

export const StudioHeaderNav: React.FC<StudioHeaderNavProps> = ({
  currentTheme,
  onThemeChange,
  hasResult,
  historyCount,
  onResetWorkspace,
  onOpenBuilder,
  onOpenGuide,
  onToggleHistory,
}) => {
  return (
    <nav className="sticky top-0 z-50 bg-white/95 dark:bg-[#09090b]/95 backdrop-blur-md border-b border-zinc-200 dark:border-zinc-800 shadow-sm">
      <div className="max-w-7xl mx-auto px-6 h-[68px] flex items-center justify-between gap-4">
        <div
          onClick={onResetWorkspace}
          className="flex items-center gap-3 cursor-pointer group shrink-0"
        >
          <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-violet-700 via-violet-600 to-purple-600 flex items-center justify-center shadow-sm text-white group-hover:scale-105 transition-transform">
            <Wand2 className="h-4.5 w-4.5" />
          </div>
          <div className="flex flex-col">
            <span className="text-base font-black font-display tracking-tight text-zinc-950 dark:text-white leading-tight">
              Resume Studio
            </span>
            <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
              ATS &amp; Career Workspace
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2.5 text-xs font-bold text-zinc-600 dark:text-zinc-300">
          <div className="flex items-center bg-zinc-100 dark:bg-zinc-900 p-1 rounded-xl border border-zinc-200 dark:border-zinc-800">
            <button
              type="button"
              onClick={() => onThemeChange("canva-light")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors duration-150 flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                currentTheme === "canva-light"
                  ? "bg-white text-violet-700 shadow-sm font-extrabold"
                  : "text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
              }`}
              title="Switch to Light Theme"
            >
              <Sun className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Light</span>
            </button>
            <button
              type="button"
              onClick={() => onThemeChange("figma-dark")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors duration-150 flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                currentTheme === "figma-dark"
                  ? "bg-zinc-950 text-white shadow-sm font-extrabold border border-zinc-800"
                  : "text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
              }`}
              title="Switch to Dark Theme"
            >
              <Moon className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Dark</span>
            </button>
          </div>

          {hasResult && (
            <button
              type="button"
              onClick={onOpenBuilder}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-violet-700 to-purple-700 text-white font-bold text-xs transition-all flex items-center gap-1.5 shadow-sm hover:from-violet-600 hover:to-purple-600 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Wand2 className="h-3.5 w-3.5" />
              <span>ATS Builder</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenGuide}
            className="px-3 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200 transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <BookOpen className="h-3.5 w-3.5 text-violet-600 dark:text-violet-400" />
            <span className="hidden sm:inline">Guide</span>
          </button>
          <button
            type="button"
            onClick={onToggleHistory}
            className="px-3 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200 transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Layers className="h-3.5 w-3.5 text-purple-600 dark:text-purple-400" />
            <span className="tabular-nums">History {historyCount > 0 && `(${historyCount})`}</span>
          </button>
        </div>
      </div>
    </nav>
  );
};

export interface ExportMenuDropdownProps {
  isOpen: boolean;
  onToggle: () => void;
  onClose: () => void;
  result: AnalysisResult;
  onOpenPdfPreview: () => void;
  onPrintFullReport: () => void;
  onExportExcel: () => void;
  onExportCsv: () => void;
}

export const ExportMenuDropdown: React.FC<ExportMenuDropdownProps> = ({
  isOpen,
  onToggle,
  onClose,
  result,
  onOpenPdfPreview,
  onPrintFullReport,
  onExportExcel,
  onExportCsv,
}) => {
  const menuContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const handlePointerDown = (e: MouseEvent) => {
      if (
        menuContainerRef.current &&
        !menuContainerRef.current.contains(e.target as Node)
      ) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("mousedown", handlePointerDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("mousedown", handlePointerDown);
    };
  }, [isOpen, onClose]);

  return (
    <div ref={menuContainerRef} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        onClick={onToggle}
        className="px-4 py-2.5 rounded-xl bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 font-bold text-xs flex items-center gap-2 shadow-sm transition-colors duration-150 cursor-pointer hover:bg-zinc-800 dark:hover:bg-zinc-100 whitespace-nowrap shrink-0"
      >
        <Download className="w-4 h-4" />
        <span>Export</span>
        <ChevronDown className="w-3 h-3 ml-0.5" />
      </button>

      {isOpen && (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-60 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-2xl py-2 z-50"
        >
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onClose();
              onOpenPdfPreview();
            }}
            className="w-full px-4 py-2.5 text-left text-xs font-semibold text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 flex items-center gap-2.5 cursor-pointer"
          >
            <Printer className="w-4 h-4 text-purple-700 dark:text-purple-400" />
            <div>
              <div className="font-bold flex items-center gap-1.5">
                <span>PDF Export Preview</span>
                <span className="text-[9px] px-1.5 py-0.5 rounded bg-purple-500/15 text-purple-800 dark:text-purple-300 font-extrabold uppercase">
                  Custom
                </span>
              </div>
              <div className="text-[10px] text-zinc-400">Toggle sections &amp; print dossier</div>
            </div>
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onClose();
              onPrintFullReport();
            }}
            className="w-full px-4 py-2 text-left text-xs font-semibold text-zinc-600 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 flex items-center gap-2.5 cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5 text-zinc-400" />
            <div>
              <div className="font-medium text-[11px]">Direct PDF Print</div>
              <div className="text-[9px] text-zinc-400">High-resolution standard print</div>
            </div>
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={async () => {
              onClose();
              const { exportFullReportToDocx } = await import("../utils/fullReportExport");
              await exportFullReportToDocx(result);
            }}
            className="w-full px-4 py-2.5 text-left text-xs font-semibold text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 flex items-center gap-2.5 cursor-pointer"
          >
            <FileText className="w-4 h-4 text-purple-700 dark:text-purple-400" />
            <div>
              <div className="font-bold">Word Document (.docx)</div>
              <div className="text-[10px] text-zinc-400">Editable executive briefing</div>
            </div>
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onClose();
              onExportExcel();
            }}
            className="w-full px-4 py-2.5 text-left text-xs font-semibold text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 flex items-center gap-2.5 cursor-pointer"
          >
            <Download className="w-4 h-4 text-purple-700 dark:text-purple-400" />
            <div>
              <div className="font-bold">Excel Spreadsheet (.xlsx)</div>
              <div className="text-[10px] text-zinc-400">Full audit score matrix</div>
            </div>
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onClose();
              onExportCsv();
            }}
            className="w-full px-4 py-2.5 text-left text-xs font-semibold text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 flex items-center gap-2.5 cursor-pointer"
          >
            <Download className="w-4 h-4 text-zinc-500" />
            <div>
              <div className="font-bold">CSV Dataset (.csv)</div>
              <div className="text-[10px] text-zinc-400">Raw tabular metrics</div>
            </div>
          </button>
        </div>
      )}
    </div>
  );
};
