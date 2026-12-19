import React, { useEffect, useRef, useState } from "react";
import { AlertCircle, Check, Notebook, XCircle } from "lucide-react";
import { Document, Page, pdfjs } from "react-pdf";
import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";
import { GlassCard } from "./ScorecardPrimitives";
import { AnalysisResult } from "../types";
import {
  sanitizeDownloadFilenameStem,
  triggerBlobDownload,
} from "../utils/fileDownload";
import {
  buildAnnotationsSummaryText,
  exportAnnotatedPdfDocument,
  findKeywordRectsInContainer,
  HIGHLIGHT_PALETTE,
  HighlightData,
  STICKY_COLOR_CONFIG,
  StickyNoteData,
} from "../utils/pdfAnnotationHelpers";
import { PdfAnnotatorToolbar } from "./PdfAnnotatorToolbar";
import { PdfAnnotatorSidebar } from "./PdfAnnotatorSidebar";

export type { StickyNoteData, HighlightData };
export { STICKY_COLOR_CONFIG };

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.min.mjs",
  import.meta.url
).toString();

interface PdfAnnotatorPanelProps {
  file: File;
  result: AnalysisResult | null;
  stickyNotes: StickyNoteData[];
  setStickyNotes: React.Dispatch<React.SetStateAction<StickyNoteData[]>>;
  highlights: HighlightData[];
  setHighlights: React.Dispatch<React.SetStateAction<HighlightData[]>>;
  pageSummaries: Record<number, string>;
  setPageSummaries: React.Dispatch<React.SetStateAction<Record<number, string>>>;
  onTakeSnapshot: () => void;
}

export function PdfAnnotatorPanel({
  file,
  result,
  stickyNotes,
  setStickyNotes,
  highlights,
  setHighlights,
  pageSummaries,
  setPageSummaries,
  onTakeSnapshot,
}: PdfAnnotatorPanelProps) {
  const [numPages, setNumPages] = useState<number>();
  const [pageNumber, setPageNumber] = useState<number>(1);
  const [pdfScale, setPdfScale] = useState<number>(0.8);
  const [sidebarSearch, setSidebarSearch] = useState<string>("");
  const [defaultStickyColor, setDefaultStickyColor] = useState<string>("yellow");
  const [annotationMode, setAnnotationMode] = useState<
    "sticky" | "highlight" | "batch"
  >("sticky");
  const [highlightColor, setHighlightColor] = useState<string>(
    HIGHLIGHT_PALETTE[0]
  );
  const [visibleStickyNotes, setVisibleStickyNotes] = useState(true);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [visibleHighlightColors, setVisibleHighlightColors] =
    useState<string[]>(HIGHLIGHT_PALETTE);
  const [batchInput, setBatchInput] = useState("");
  const [batchFeedback, setBatchFeedback] = useState<string | null>(null);
  const [activeBatchKeywords, setActiveBatchKeywords] = useState<
    { keyword: string; color: string }[]
  >([]);
  const [isBatchSuggestOpen, setIsBatchSuggestOpen] = useState(false);
  const [pendingNoteClear, setPendingNoteClear] = useState<
    "page" | "all" | null
  >(null);

  const feedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
    };
  }, []);

  const handleBatchHighlight = (targetKeyword: string, customColor?: string) => {
    const trimmed = targetKeyword.trim();
    if (!trimmed) return;
    const colorToUse =
      customColor ||
      highlightColor ||
      HIGHLIGHT_PALETTE[activeBatchKeywords.length % HIGHLIGHT_PALETTE.length];

    const containerEl = document.getElementById("pdf-page-container");
    if (!containerEl) return;

    const rects = findKeywordRectsInContainer(containerEl, trimmed);
    if (rects.length > 0) {
      const newHighlight: HighlightData = {
        id: `batch_${trimmed.toLowerCase()}_p${pageNumber}_${Date.now()}`,
        rects,
        color: colorToUse,
        pageNumber,
        keyword: trimmed,
      };
      setHighlights((prev) => [
        ...prev.filter(
          (h) =>
            !(
              h.pageNumber === pageNumber &&
              h.keyword?.toLowerCase() === trimmed.toLowerCase()
            )
        ),
        newHighlight,
      ]);
      setBatchFeedback(
        `Highlighted ${rects.length} instance(s) of "${trimmed}" on Page ${pageNumber}`
      );
    } else {
      setBatchFeedback(
        `0 instances of "${trimmed}" found on Page ${pageNumber}.`
      );
    }

    setActiveBatchKeywords((prev) => {
      if (prev.some((k) => k.keyword.toLowerCase() === trimmed.toLowerCase())) {
        return prev.map((k) =>
          k.keyword.toLowerCase() === trimmed.toLowerCase()
            ? { ...k, color: colorToUse }
            : k
        );
      }
      return [...prev, { keyword: trimmed, color: colorToUse }];
    });
    setAnnotationMode("batch");
    if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
    feedbackTimerRef.current = setTimeout(() => {
      if (isMountedRef.current) setBatchFeedback(null);
    }, 4000);
  };

  const clearBatchHighlight = (targetKeyword: string) => {
    const lower = targetKeyword.toLowerCase();
    setHighlights((prev) =>
      prev.filter((h) => !h.keyword || h.keyword.toLowerCase() !== lower)
    );
    setActiveBatchKeywords((prev) =>
      prev.filter((k) => k.keyword.toLowerCase() !== lower)
    );
  };

  const clearAllBatchHighlights = () => {
    setHighlights((prev) => prev.filter((h) => !h.keyword));
    setActiveBatchKeywords([]);
  };

  useEffect(() => {
    if (activeBatchKeywords.length === 0) return;
    const timer = setTimeout(() => {
      const containerEl = document.getElementById("pdf-page-container");
      if (!containerEl) return;
      activeBatchKeywords.forEach(({ keyword, color }) => {
        const rects = findKeywordRectsInContainer(containerEl, keyword);
        if (rects.length > 0) {
          const newHl: HighlightData = {
            id: `batch_${keyword.toLowerCase()}_p${pageNumber}_${Date.now()}`,
            rects,
            color,
            pageNumber,
            keyword,
          };
          setHighlights((prev) => [
            ...prev.filter(
              (h) =>
                !(
                  h.pageNumber === pageNumber &&
                  h.keyword?.toLowerCase() === keyword.toLowerCase()
                )
            ),
            newHl,
          ]);
        }
      });
    }, 400);
    return () => clearTimeout(timer);
  }, [pageNumber, activeBatchKeywords, setHighlights]);

  const handleExportAnnotatedPdf = async () => {
    setIsExportingPdf(true);
    setExportError(null);
    try {
      await exportAnnotatedPdfDocument({
        file,
        highlights,
        stickyNotes,
        visibleHighlightColors,
        visibleStickyNotes,
      });
    } catch {
      if (isMountedRef.current) {
        setExportError(
          "Could not export annotated PDF. Ensure the document is not password-protected."
        );
      }
    } finally {
      if (isMountedRef.current) setIsExportingPdf(false);
    }
  };

  const handleExportStickyNotesSummary = () => {
    const hasPageSummaries = Object.values(pageSummaries).some(
      (s) => s && s.trim()
    );
    if (stickyNotes.length === 0 && !hasPageSummaries) return;
    const content = buildAnnotationsSummaryText({
      fileName: file.name,
      pageSummaries,
      stickyNotes,
    });
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const stem = sanitizeDownloadFilenameStem(
      file.name.replace(/\.[^/.]+$/, ""),
      "document"
    );
    triggerBlobDownload(blob, `Notes_${stem}.txt`);
  };

  const hasAnyAnnotations =
    stickyNotes.length > 0 ||
    highlights.length > 0 ||
    Object.values(pageSummaries).some((s) => Boolean(s?.trim()));

  return (
    <div className="mt-8 flex justify-center" id="pdf-viewer-container">
      <GlassCard className="w-full relative flex flex-col items-center">
        <PdfAnnotatorToolbar
          result={result}
          annotationMode={annotationMode}
          defaultStickyColor={defaultStickyColor}
          highlightColor={highlightColor}
          visibleStickyNotes={visibleStickyNotes}
          isExportingPdf={isExportingPdf}
          exportError={exportError}
          stickyNotesCount={stickyNotes.length}
          pendingNoteClear={pendingNoteClear}
          pdfScale={pdfScale}
          pageNumber={pageNumber}
          numPages={numPages}
          batchInput={batchInput}
          batchFeedback={batchFeedback}
          activeBatchKeywords={activeBatchKeywords}
          isBatchSuggestOpen={isBatchSuggestOpen}
          onSetAnnotationMode={setAnnotationMode}
          onSetDefaultStickyColor={setDefaultStickyColor}
          onSetHighlightColor={setHighlightColor}
          onToggleVisibleStickyNotes={() =>
            setVisibleStickyNotes((prev) => !prev)
          }
          onTakeSnapshot={onTakeSnapshot}
          onExportAnnotatedPdf={handleExportAnnotatedPdf}
          onSetPendingNoteClear={setPendingNoteClear}
          onConfirmClearNotes={() => {
            setStickyNotes((prev) =>
              pendingNoteClear === "page"
                ? prev.filter((n) => n.pageNumber !== pageNumber)
                : []
            );
            setPendingNoteClear(null);
          }}
          onChangePdfScale={setPdfScale}
          onChangePageNumber={setPageNumber}
          onDismissExportError={() => setExportError(null)}
          onSetBatchInput={setBatchInput}
          onSetIsBatchSuggestOpen={setIsBatchSuggestOpen}
          onBatchHighlight={(kw) => handleBatchHighlight(kw)}
          onClearBatchHighlight={clearBatchHighlight}
          onClearAllBatchHighlights={clearAllBatchHighlights}
        />

        <div className="flex flex-col xl:flex-row w-full gap-4 items-start">
          <div className="w-full flex-grow space-y-3">
            <div className="bg-zinc-100 dark:bg-zinc-950/60 p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 w-full overflow-auto flex justify-center document-preview-container max-h-[600px] relative">
              <div
                id="pdf-page-container"
                className={`relative ${
                  annotationMode === "sticky"
                    ? "cursor-crosshair"
                    : "cursor-text"
                }`}
                onMouseUp={(e) => {
                  if (annotationMode !== "highlight") return;
                  const target = e.target as HTMLElement;
                  if (
                    target.closest(".sticky-note") ||
                    target.closest(".pdf-highlight")
                  )
                    return;
                  const selection = window.getSelection();
                  if (!selection || selection.isCollapsed) return;
                  const range = selection.getRangeAt(0);
                  const rects = Array.from(range.getClientRects());
                  if (rects.length === 0) return;
                  const container = e.currentTarget.getBoundingClientRect();
                  setHighlights((prev) => [
                    ...prev,
                    {
                      id: `hl_${Date.now()}`,
                      rects: rects.map((r) => ({
                        top: r.top - container.top,
                        left: r.left - container.left,
                        width: r.width,
                        height: r.height,
                      })),
                      color: highlightColor,
                      pageNumber,
                    },
                  ]);
                  selection.removeAllRanges();
                }}
                onClick={(e) => {
                  if (annotationMode !== "sticky") return;
                  const target = e.target as HTMLElement;
                  if (
                    target.closest(".sticky-note") ||
                    target.closest(".pdf-highlight")
                  )
                    return;
                  const rect = e.currentTarget.getBoundingClientRect();
                  setStickyNotes((prev) => [
                    ...prev,
                    {
                      id: `note_${Date.now()}`,
                      x: e.clientX - rect.left,
                      y: e.clientY - rect.top,
                      text: "",
                      isOpen: true,
                      pageNumber,
                      color: defaultStickyColor,
                    },
                  ]);
                }}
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
                      <AlertCircle className="h-4 w-4" /> Failed to load PDF
                      preview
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
                            setHighlights((prev) =>
                              prev.filter((h) => h.id !== hl.id)
                            );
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
                              setStickyNotes((notes) =>
                                notes.map((n) =>
                                  n.id === note.id
                                    ? { ...n, isOpen: !n.isOpen }
                                    : n
                                )
                              )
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
                                  setStickyNotes((notes) =>
                                    notes.map((n) =>
                                      n.id === note.id
                                        ? { ...n, text: e.target.value }
                                        : n
                                    )
                                  )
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
                                        setStickyNotes((notes) =>
                                          notes.map((n) =>
                                            n.id === note.id
                                              ? { ...n, color: ckey }
                                              : n
                                          )
                                        )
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

            <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800 text-left space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-zinc-950 dark:text-white">
                <label
                  htmlFor={`pdf-page-notes-${pageNumber}`}
                  className="flex items-center gap-2"
                >
                  <Notebook className="w-4 h-4 text-violet-600 dark:text-violet-400" />
                  Page {pageNumber} Notes
                </label>
                {pageSummaries[pageNumber]?.trim() && (
                  <span className="text-[10px] font-semibold text-violet-700 dark:text-violet-300 flex items-center gap-1">
                    <Check className="w-3 h-3" /> Saved
                  </span>
                )}
              </div>
              <textarea
                id={`pdf-page-notes-${pageNumber}`}
                value={pageSummaries[pageNumber] || ""}
                onChange={(e) =>
                  setPageSummaries((prev) => ({
                    ...prev,
                    [pageNumber]: e.target.value,
                  }))
                }
                placeholder={`Add notes for Page ${pageNumber}...`}
                className="w-full h-16 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl p-2.5 text-xs text-zinc-900 dark:text-zinc-200 placeholder-zinc-400 focus:outline-none focus:border-violet-500 resize-y"
              />
            </div>
          </div>

          {hasAnyAnnotations && (
            <PdfAnnotatorSidebar
              sidebarSearch={sidebarSearch}
              stickyNotes={stickyNotes}
              highlights={highlights}
              pageSummaries={pageSummaries}
              visibleHighlightColors={visibleHighlightColors}
              onChangeSearch={setSidebarSearch}
              onJumpToPage={setPageNumber}
              onDeleteStickyNote={(id) =>
                setStickyNotes((prev) => prev.filter((n) => n.id !== id))
              }
              onDeleteHighlight={(id) =>
                setHighlights((prev) => prev.filter((h) => h.id !== id))
              }
              onToggleHighlightColor={(color) =>
                setVisibleHighlightColors((prev) =>
                  prev.includes(color)
                    ? prev.filter((x) => x !== color)
                    : [...prev, color]
                )
              }
              onExportSummaryTxt={handleExportStickyNotesSummary}
            />
          )}
        </div>
      </GlassCard>
    </div>
  );
}
