import React from "react";
import { Info, Layers, Search, Trash2, X } from "lucide-react";
import {
  HIGHLIGHT_PALETTE,
  HighlightData,
  STICKY_COLOR_CONFIG,
  StickyNoteData,
} from "../utils/pdfAnnotationHelpers";

interface PdfAnnotatorSidebarProps {
  sidebarSearch: string;
  stickyNotes: StickyNoteData[];
  highlights: HighlightData[];
  pageSummaries: Record<number, string>;
  visibleHighlightColors: string[];
  onChangeSearch: (value: string) => void;
  onJumpToPage: (page: number) => void;
  onDeleteStickyNote: (id: string) => void;
  onDeleteHighlight: (id: string) => void;
  onToggleHighlightColor: (color: string) => void;
  onExportSummaryTxt: () => void;
}

export const PdfAnnotatorSidebar: React.FC<PdfAnnotatorSidebarProps> = ({
  sidebarSearch,
  stickyNotes,
  highlights,
  pageSummaries,
  visibleHighlightColors,
  onChangeSearch,
  onJumpToPage,
  onDeleteStickyNote,
  onDeleteHighlight,
  onToggleHighlightColor,
  onExportSummaryTxt,
}) => {
  const query = sidebarSearch.toLowerCase().trim();
  const filteredStickyNotes = stickyNotes.filter((n) => {
    if (!query) return true;
    const key = n.color && STICKY_COLOR_CONFIG[n.color] ? n.color : "yellow";
    return (
      n.text?.toLowerCase().includes(query) ||
      STICKY_COLOR_CONFIG[key].label.toLowerCase().includes(query) ||
      `page ${n.pageNumber}`.includes(query)
    );
  });
  const filteredHighlights = highlights.filter(
    (hl) =>
      !query ||
      hl.keyword?.toLowerCase().includes(query) ||
      `page ${hl.pageNumber}`.includes(query)
  );
  const filteredPageSummaries = Object.entries(pageSummaries).filter(
    ([pNum, txt]) =>
      Boolean(txt?.trim()) &&
      (!query || txt.toLowerCase().includes(query) || `page ${pNum}`.includes(query))
  );

  return (
    <div className="w-full xl:w-72 shrink-0 space-y-3">
      <div className="relative">
        <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          aria-label="Filter PDF annotations"
          placeholder="Filter annotations..."
          value={sidebarSearch}
          onChange={(e) => onChangeSearch(e.target.value)}
          className="w-full bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl pl-8 pr-7 py-2 text-xs text-zinc-900 dark:text-white focus:outline-none focus:border-violet-500"
        />
        {sidebarSearch && (
          <button
            type="button"
            aria-label="Clear annotation filter"
            onClick={() => onChangeSearch("")}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 cursor-pointer"
          >
            <X className="w-3 h-3" />
          </button>
        )}
      </div>

      <div className="flex items-center justify-between text-[11px] px-1">
        <div className="flex items-center gap-1.5">
          <Layers className="w-3.5 h-3.5 text-violet-600" />
          <span className="font-bold">
            {filteredStickyNotes.length +
              filteredHighlights.length +
              filteredPageSummaries.length}{" "}
            Annotations
          </span>
        </div>
        <button
          type="button"
          onClick={onExportSummaryTxt}
          className="text-violet-700 dark:text-violet-300 font-bold hover:underline cursor-pointer"
        >
          Export TXT
        </button>
      </div>

      {query &&
        filteredStickyNotes.length === 0 &&
        filteredHighlights.length === 0 &&
        filteredPageSummaries.length === 0 && (
          <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 text-center text-xs text-zinc-500">
            <Info className="w-5 h-5 mx-auto mb-1 opacity-50" />
            No matching annotations
          </div>
        )}

      <div className="space-y-2 max-h-[420px] overflow-y-auto">
        {filteredStickyNotes.map((note, idx) => {
          const key =
            note.color && STICKY_COLOR_CONFIG[note.color] ? note.color : "yellow";
          const conf = STICKY_COLOR_CONFIG[key];
          return (
            <div
              key={`sb-note-${note.id}-${idx}`}
              onClick={() => onJumpToPage(note.pageNumber)}
              className="p-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800 text-left cursor-pointer hover:border-violet-500/40"
            >
              <div className="flex items-center justify-between text-[10px] font-bold mb-1">
                <span>
                  {conf.label} · Page {note.pageNumber}
                </span>
                <button
                  type="button"
                  aria-label={`Delete sticky note on page ${note.pageNumber}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteStickyNote(note.id);
                  }}
                  className="text-zinc-400 hover:text-rose-500 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
              <p className="text-[11px] text-zinc-600 dark:text-zinc-300 line-clamp-2">
                {note.text || "Empty note"}
              </p>
            </div>
          );
        })}
        {filteredHighlights.map((hl, idx) => (
          <div
            key={`sb-hl-${hl.id}-${idx}`}
            onClick={() => onJumpToPage(hl.pageNumber)}
            className="p-2 rounded-xl bg-zinc-50 dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800 flex items-center justify-between text-[11px] cursor-pointer"
          >
            <span className="truncate font-semibold">
              {hl.keyword ? `"${hl.keyword}"` : "Highlight"} · p.{hl.pageNumber}
            </span>
            <button
              type="button"
              aria-label={`Delete highlight on page ${hl.pageNumber}`}
              onClick={(e) => {
                e.stopPropagation();
                onDeleteHighlight(hl.id);
              }}
              className="text-zinc-400 hover:text-rose-500 cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
        ))}
      </div>

      {highlights.length > 0 && (
        <div className="flex items-center justify-between pt-2 border-t border-zinc-200 dark:border-zinc-800 text-[10px] text-zinc-500">
          <span>Color filter:</span>
          <div className="flex gap-1.5">
            {HIGHLIGHT_PALETTE.map((c, idx) => {
              const vis = visibleHighlightColors.includes(c);
              return (
                <button
                  key={c}
                  type="button"
                  aria-label={`Toggle highlight color filter ${idx + 1}`}
                  onClick={() => onToggleHighlightColor(c)}
                  className={`w-3 h-3 rounded-full cursor-pointer ${
                    vis ? "ring-1 ring-violet-500" : "opacity-30"
                  }`}
                  style={{ backgroundColor: c }}
                />
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
