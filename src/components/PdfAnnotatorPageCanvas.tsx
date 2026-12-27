import React from "react";
import { AlertCircle, XCircle } from "lucide-react";
import { Document, Page } from "react-pdf";
import {
  HighlightData,
  STICKY_COLOR_CONFIG,
  StickyNoteData,
} from "../utils/pdfAnnotationHelpers";

export interface PdfAnnotatorPageCanvasProps {
  file: File;
  pageNumber: number;
  pdfScale: number;
  annotationMode: "sticky" | "highlight" | "batch";
  defaultStickyColor: string;
  highlightColor: string;
  visibleStickyNotes: boolean;
  visibleHighlightColors: string[];
  highlights: HighlightData[];
  stickyNotes: StickyNoteData[];
  setNumPages: React.Dispatch<React.SetStateAction<number | undefined>>;
  setPageNumber: React.Dispatch<React.SetStateAction<number>>;
  setHighlights: React.Dispatch<React.SetStateAction<HighlightData[]>>;
  setStickyNotes: React.Dispatch<React.SetStateAction<StickyNoteData[]>>;
}

export const PdfAnnotatorPageCanvas: React.FC<PdfAnnotatorPageCanvasProps> = ({
  file,
  pageNumber,
  pdfScale,
  annotationMode,
  defaultStickyColor,
  highlightColor,
  visibleStickyNotes,
  visibleHighlightColors,
  highlights,
  stickyNotes,
  setNumPages,
  setPageNumber,
  setHighlights,
  setStickyNotes,
}) => {
  const updateStickyNote = (
    id: string,
    patch: Partial<Pick<StickyNoteData, "isOpen" | "text" | "color">>
  ) => {
    setStickyNotes((notes) =>
      notes.map((n) => (n.id === id ? { ...n, ...patch } : n))
    );
  };

  const handleMouseUpHighlight = (e: React.MouseEvent<HTMLDivElement>) => {
    if (annotationMode !== "highlight") return;
    const target = e.target as HTMLElement;
    if (target.closest(".sticky-note") || target.closest(".pdf-highlight")) {
      return;
    }
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed || selection.rangeCount === 0) return;
    const range = selection.getRangeAt(0);
    const container = e.currentTarget.getBoundingClientRect();
    const rects = Array.from(range.getClientRects())
      .filter((r) => r.width > 1 && r.height > 1)
      .map((r) => ({
        top: r.top - container.top,
        left: r.left - container.left,
        width: r.width,
        height: r.height,
      }));
    if (rects.length === 0) return;
    setHighlights((prev) => [
      ...prev,
      {
        id: `hl_${Date.now()}`,
        rects,
        color: highlightColor,
        pageNumber,
      },
    ]);
    selection.removeAllRanges();
  };

  const handleClickPlaceSticky = (e: React.MouseEvent<HTMLDivElement>) => {
    if (annotationMode !== "sticky") return;
    const target = e.target as HTMLElement;
    if (target.closest(".sticky-note") || target.closest(".pdf-highlight")) {
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    setStickyNotes((prev) => [
      ...prev,
      {
        id: `note_${Date.now()}`,
        x: Math.max(0, e.clientX - rect.left),
        y: Math.max(0, e.clientY - rect.top),
        text: "",
        isOpen: true,
        pageNumber,
        color: defaultStickyColor,
      },
    ]);
  };

  return (
    <div className="bg-zinc-100 dark:bg-zinc-950/60 p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 w-full overflow-auto flex justify-center document-preview-container max-h-[600px] relative">
      <div
        id="pdf-page-container"
        className={`relative ${
          annotationMode === "sticky" ? "cursor-crosshair" : "cursor-text"
        }`}
        onMouseUp={handleMouseUpHighlight}
        onClick={handleClickPlaceSticky}
      >
        <Document
          file={file}
          onLoadSuccess={({ numPages: n }) => {
            setNumPages(n);
            setPageNumber(1);
          }}
          loading={
            <div className="p-12 text-zinc-500 text-xs font-bold uppercase tracking-widest">
              Loading Document...
            </div>
          }
          error={
            <div className="p-8 text-rose-500 text-xs font-bold flex items-center gap-2">
              <AlertCircle className="h-4 w-4" /> Failed to load PDF preview
            </div>
          }
        >
          <Page
            pageNumber={pageNumber}
            width={1000}
            scale={pdfScale}
            renderTextLayer={true}
            renderAnnotationLayer={true}
            className="shadow-2xl !bg-transparent mx-auto"
          />
        </Document>

        {highlights
          .filter(
            (h) =>
              h.pageNumber === pageNumber &&
              visibleHighlightColors.includes(h.color)
          )
          .map((hl, hlIdx) => (
            <div
              key={`hl-${hl.id}-${hlIdx}`}
              className="absolute inset-0 pointer-events-none z-10"
            >
              {hl.rects.map((r, i) => (
                <div
                  key={`hl-rect-${hl.id}-${i}`}
                  className="absolute mix-blend-multiply pdf-highlight pointer-events-auto cursor-pointer"
                  style={{
                    top: r.top,
                    left: r.left,
                    width: r.width,
                    height: r.height,
                    backgroundColor: hl.color,
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    setHighlights((prev) => prev.filter((h) => h.id !== hl.id));
                  }}
                  title="Click to remove highlight"
                />
              ))}
            </div>
          ))}

        {visibleStickyNotes &&
          stickyNotes
            .filter((n) => n.pageNumber === pageNumber)
            .map((note, noteIdx) => {
              const colorKey =
                note.color && STICKY_COLOR_CONFIG[note.color]
                  ? note.color
                  : "yellow";
              const conf = STICKY_COLOR_CONFIG[colorKey];
              return (
                <div
                  key={`note-${note.id}-${noteIdx}`}
                  className={`sticky-note absolute z-50 rounded-xl ${conf.bodyBg} shadow-2xl border ${conf.borderColor} overflow-hidden`}
                  style={{ left: note.x, top: note.y, width: 220 }}
                  onClick={(e) => e.stopPropagation()}
                >
                  <div
                    className={`flex justify-between items-center ${conf.headerBg} p-2 cursor-pointer`}
                    onClick={() =>
                      updateStickyNote(note.id, { isOpen: !note.isOpen })
                    }
                  >
                    <span className="text-[10px] font-black uppercase tracking-wider">
                      {conf.label}
                    </span>
                    <button
                      type="button"
                      aria-label={`Remove ${conf.label} sticky note`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setStickyNotes((notes) =>
                          notes.filter((n) => n.id !== note.id)
                        );
                      }}
                      className="cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  {note.isOpen && (
                    <div className="p-2.5 space-y-2">
                      <textarea
                        autoFocus
                        aria-label={`${conf.label} sticky note text`}
                        className={`w-full h-20 bg-transparent resize-none outline-none ${conf.textColor} text-xs ${conf.placeholderColor}`}
                        placeholder={`Type ${conf.label.toLowerCase()} note...`}
                        value={note.text}
                        onChange={(e) =>
                          updateStickyNote(note.id, { text: e.target.value })
                        }
                      />
                      <div className="flex items-center justify-end gap-1 pt-1 border-t border-black/10">
                        {Object.entries(STICKY_COLOR_CONFIG).map(
                          ([ckey, cval]) => (
                            <button
                              key={ckey}
                              type="button"
                              aria-label={`Change note color to ${cval.label}`}
                              onClick={() =>
                                updateStickyNote(note.id, { color: ckey })
                              }
                              className={`w-3.5 h-3.5 rounded-full border border-black/20 cursor-pointer ${
                                colorKey === ckey
                                  ? "scale-125 ring-1 ring-black/40"
                                  : "opacity-60"
                              }`}
                              style={{ backgroundColor: cval.dotColor }}
                            />
                          )
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
      </div>
    </div>
  );
};
