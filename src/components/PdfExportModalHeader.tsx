import React from "react";
import { Printer, X } from "lucide-react";

interface PdfExportModalHeaderProps {
  onClose: () => void;
}

export const PdfExportModalHeader: React.FC<PdfExportModalHeaderProps> = ({
  onClose,
}) => (
  <div className="px-6 py-4 bg-white dark:bg-[#111116] border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between shrink-0">
    <div className="flex items-center gap-3">
      <div className="h-10 w-10 rounded-2xl bg-violet-50 dark:bg-violet-950/60 border border-violet-200 dark:border-violet-800 flex items-center justify-center text-violet-700 dark:text-violet-400">
        <Printer className="w-5 h-5" aria-hidden="true" />
      </div>
      <div>
        <div className="flex items-center gap-2">
          <h3
            id="pdf-export-preview-title"
            className="text-lg font-black font-display tracking-tight text-zinc-950 dark:text-white"
          >
            PDF Export Preview
          </h3>
          <span className="px-2.5 py-0.5 rounded-full bg-violet-50 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300 text-[10px] font-black uppercase tracking-wider border border-violet-200 dark:border-violet-800">
            Template & Section Filter
          </span>
        </div>
        <p className="text-xs text-zinc-600 dark:text-zinc-400 font-medium">
          Select an export layout template and customize printable sections
        </p>
      </div>
    </div>

    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={onClose}
        className="h-9 w-9 rounded-xl bg-zinc-100 dark:bg-[#16161d] hover:bg-zinc-200 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white transition-colors flex items-center justify-center cursor-pointer"
        aria-label="Close modal"
      >
        <X className="w-5 h-5" aria-hidden="true" />
      </button>
    </div>
  </div>
);
