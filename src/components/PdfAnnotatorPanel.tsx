import React, { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  BookmarkPlus,
  Check,
  ChevronDown,
  ChevronUp,
  Download,
  FileText,
  Info,
  Layers,
  Notebook,
  RotateCcw,
  Search,
  Tag,
  Trash2,
  Wand2,
  X,
  XCircle,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { Document, Page, pdfjs } from "react-pdf";
import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";
import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import { GlassCard } from "./ScorecardPrimitives";
import { AnalysisResult } from "../types";

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.min.mjs",
  import.meta.url
).toString();

export interface StickyNoteData {
  id: string;
  x: number;
  y: number;
  text: string;
  isOpen: boolean;
  pageNumber: number;
  color?: string;
}

export interface HighlightData {
  id: string;
  rects: { top: number; left: number; width: number; height: number }[];
  color: string;
  pageNumber: number;
  keyword?: string;
}

export const STICKY_COLOR_CONFIG: Record<
  string,
  {
    label: string;
    dotColor: string;
    headerBg: string;
    bodyBg: string;
    borderColor: string;
    textColor: string;
    placeholderColor: string;
  }
> = {
  yellow: {
    label: "Edit",
    dotColor: "#7e22ce",
    headerBg: "bg-violet-700 text-white hover:bg-violet-800",
    bodyBg: "bg-violet-50/95 text-zinc-950 border-violet-400",
    borderColor: "border-violet-400",
    textColor: "text-zinc-900",
    placeholderColor: "placeholder:text-violet-700/60",
  },
  green: {
    label: "Keep",
    dotColor: "#6b21a8",
    headerBg: "bg-purple-700 text-white hover:bg-purple-800",
    bodyBg: "bg-purple-50/95 text-zinc-950 border-purple-400",
    borderColor: "border-purple-400",
    textColor: "text-zinc-900",
    placeholderColor: "placeholder:text-purple-700/60",
  },
  red: {
    label: "Remove",
    dotColor: "#e11d48",
    headerBg: "bg-rose-600 text-white hover:bg-rose-700",
    bodyBg: "bg-rose-50/95 text-zinc-950 border-rose-400",
    borderColor: "border-rose-400",
    textColor: "text-zinc-900",
    placeholderColor: "placeholder:text-rose-700/60",
  },
  blue: {
    label: "Idea",
    dotColor: "#4c1d95",
    headerBg: "bg-violet-900 text-white hover:bg-violet-950",
    bodyBg: "bg-zinc-50/95 text-zinc-950 border-violet-500",
    borderColor: "border-violet-500",
    textColor: "text-zinc-900",
    placeholderColor: "placeholder:text-zinc-500",
  },
  purple: {
    label: "Question",
    dotColor: "#18181b",
    headerBg: "bg-zinc-900 text-white hover:bg-zinc-800",
    bodyBg: "bg-white/95 text-zinc-950 border-zinc-400",
    borderColor: "border-zinc-400",
    textColor: "text-zinc-900",
    placeholderColor: "placeholder:text-zinc-500",
  },
};

const HIGHLIGHT_PALETTE = [
  "rgba(126, 34, 206, 0.35)",
  "rgba(168, 85, 247, 0.35)",
  "rgba(76, 29, 149, 0.32)",
  "rgba(225, 29, 72, 0.32)",
];

const INDUSTRY_SKILL_DATABASE: Record<string, { category: string; skills: string[] }[]> = {
  software: [
    { category: "Frontend & Web", skills: ["TypeScript", "React", "Next.js", "Vue.js", "Tailwind CSS", "GraphQL"] },
    { category: "Backend & APIs", skills: ["Node.js", "Python", "Go", "Java", "REST APIs", "Microservices"] },
    { category: "Cloud & Infrastructure", skills: ["AWS", "Kubernetes", "Docker", "Terraform", "CI/CD", "PostgreSQL"] },
  ],
  data: [
    { category: "AI & ML", skills: ["PyTorch", "TensorFlow", "Scikit-Learn", "LLMs", "NLP", "LangChain"] },
    { category: "Data Engineering", skills: ["Python", "SQL", "Apache Spark", "Airflow", "Snowflake", "BigQuery"] },
  ],
  product: [
    { category: "Product Delivery", skills: ["Product Roadmap", "User Research", "Agile", "OKRs", "PRDs"] },
    { category: "Growth & Analytics", skills: ["KPI Tracking", "A/B Testing", "Funnel Optimization", "SQL"] },
  ],
  finance: [
    { category: "Financial Analysis", skills: ["Financial Modeling", "Valuation", "EBITDA", "DCF Modeling", "Forecasting"] },
  ],
  leadership: [
    { category: "Executive Management", skills: ["P&L Management", "Strategic Planning", "Change Management", "Governance"] },
  ],
};

function getMatchedIndustrySkills(targetRole?: string, inputQuery?: string) {
  const roleLower = (targetRole || "").toLowerCase();
  let key = "software";
  if (roleLower.includes("data") || roleLower.includes("machine") || roleLower.includes("ai")) {
    key = "data";
  } else if (roleLower.includes("product") || roleLower.includes("program")) {
    key = "product";
  } else if (roleLower.includes("finan") || roleLower.includes("account")) {
    key = "finance";
  } else if (roleLower.includes("director") || roleLower.includes("vp") || roleLower.includes("chief")) {
    key = "leadership";
  }

  const db = INDUSTRY_SKILL_DATABASE[key] || INDUSTRY_SKILL_DATABASE.software;
  const matchedMap: Record<string, string[]> = {};
  const query = (inputQuery || "").toLowerCase().trim();

  db.forEach((cat) => {
    const filtered = cat.skills.filter((sk) => !query || sk.toLowerCase().includes(query));
    if (filtered.length > 0) matchedMap[cat.category] = filtered;
  });

  return { skillsByCategory: matchedMap };
}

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
  const [annotationMode, setAnnotationMode] = useState<"sticky" | "highlight" | "batch">("sticky");
  const [highlightColor, setHighlightColor] = useState<string>(HIGHLIGHT_PALETTE[0]);
  const [visibleStickyNotes, setVisibleStickyNotes] = useState(true);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [visibleHighlightColors, setVisibleHighlightColors] = useState<string[]>(HIGHLIGHT_PALETTE);
  const [batchInput, setBatchInput] = useState("");
  const [batchFeedback, setBatchFeedback] = useState<string | null>(null);
  const [activeBatchKeywords, setActiveBatchKeywords] = useState<{ keyword: string; color: string }[]>([]);
  const [isBatchSuggestOpen, setIsBatchSuggestOpen] = useState(false);
  const [pendingNoteClear, setPendingNoteClear] = useState<"page" | "all" | null>(null);

  const findKeywordRectsInContainer = useCallback(
    (containerEl: HTMLElement, keyword: string) => {
      if (!keyword || !keyword.trim() || !containerEl) return [];
      const containerRect = containerEl.getBoundingClientRect();
      const rects: { top: number; left: number; width: number; height: number }[] = [];
      const lowerKeyword = keyword.toLowerCase().trim();
      const treeWalker = document.createTreeWalker(containerEl, NodeFilter.SHOW_TEXT, null);
      const textNodes: Text[] = [];
      let currentNode = treeWalker.nextNode();
      while (currentNode) {
        if (
          currentNode.parentElement &&
          !currentNode.parentElement.closest(".sticky-note") &&
          !currentNode.parentElement.closest(".pdf-highlight") &&
          !currentNode.parentElement.closest(".no-pdf-scan")
        ) {
          textNodes.push(currentNode as Text);
        }
        currentNode = treeWalker.nextNode();
      }

      for (const node of textNodes) {
        const lowerText = (node.nodeValue || "").toLowerCase();
        let index = lowerText.indexOf(lowerKeyword);
        while (index !== -1) {
          try {
            const range = document.createRange();
            range.setStart(node, index);
            range.setEnd(node, index + lowerKeyword.length);
            for (const r of Array.from(range.getClientRects())) {
              if (r.width > 0 && r.height > 0) {
                rects.push({
                  top: r.top - containerRect.top,
                  left: r.left - containerRect.left,
                  width: r.width,
                  height: r.height,
                });
              }
            }
          } catch {
            // ignore partial node mismatch
          }
          index = lowerText.indexOf(lowerKeyword, index + lowerKeyword.length);
        }
      }
      return rects;
    },
    []
  );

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
          (h) => !(h.pageNumber === pageNumber && h.keyword?.toLowerCase() === trimmed.toLowerCase())
        ),
        newHighlight,
      ]);
      setBatchFeedback(`Highlighted ${rects.length} instance(s) of "${trimmed}" on Page ${pageNumber}`);
    } else {
      setBatchFeedback(`0 instances of "${trimmed}" found on Page ${pageNumber}.`);
    }

    setActiveBatchKeywords((prev) => {
      if (prev.some((k) => k.keyword.toLowerCase() === trimmed.toLowerCase())) {
        return prev.map((k) =>
          k.keyword.toLowerCase() === trimmed.toLowerCase() ? { ...k, color: colorToUse } : k
        );
      }
      return [...prev, { keyword: trimmed, color: colorToUse }];
    });
    setAnnotationMode("batch");
    setTimeout(() => setBatchFeedback(null), 4000);
  };

  const clearBatchHighlight = (targetKeyword: string) => {
    const lower = targetKeyword.toLowerCase();
    setHighlights((prev) => prev.filter((h) => !h.keyword || h.keyword.toLowerCase() !== lower));
    setActiveBatchKeywords((prev) => prev.filter((k) => k.keyword.toLowerCase() !== lower));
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
              (h) => !(h.pageNumber === pageNumber && h.keyword?.toLowerCase() === keyword.toLowerCase())
            ),
            newHl,
          ]);
        }
      });
    }, 400);
    return () => clearTimeout(timer);
  }, [pageNumber, activeBatchKeywords, findKeywordRectsInContainer, setHighlights]);

  const exportAnnotatedPdf = async () => {
    setIsExportingPdf(true);
    setExportError(null);
    try {
      const arrayBuffer = await file.arrayBuffer();
      const pdfDoc = await PDFDocument.load(arrayBuffer);
      const pages = pdfDoc.getPages();
      const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
      const renderWidth = 800;

      highlights.forEach((h) => {
        if (!visibleHighlightColors.includes(h.color)) return;
        const pageIndex = h.pageNumber - 1;
        if (pageIndex < 0 || pageIndex >= pages.length) return;
        const page = pages[pageIndex];
        const { width: pdfWidth, height: pdfHeight } = page.getSize();
        const scale = pdfWidth / renderWidth;
        const match = h.color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
        const colorObj = match
          ? rgb(parseInt(match[1]) / 255, parseInt(match[2]) / 255, parseInt(match[3]) / 255)
          : rgb(0.55, 0.36, 0.96);
        const opacity = match && match[4] ? parseFloat(match[4]) : 0.35;

        h.rects.forEach((rect) => {
          page.drawRectangle({
            x: rect.left * scale,
            y: pdfHeight - (rect.top + rect.height) * scale,
            width: rect.width * scale,
            height: rect.height * scale,
            color: colorObj,
            opacity,
          });
        });
      });

      if (visibleStickyNotes) {
        stickyNotes.forEach((note) => {
          const pageIndex = note.pageNumber - 1;
          if (pageIndex < 0 || pageIndex >= pages.length) return;
          const page = pages[pageIndex];
          const { width: pdfWidth, height: pdfHeight } = page.getSize();
          const scale = pdfWidth / renderWidth;
          const colorKey = note.color && STICKY_COLOR_CONFIG[note.color] ? note.color : "yellow";
          const catLabel = STICKY_COLOR_CONFIG[colorKey].label;
          const textContent = note.text ? note.text.trim() : "";
          const rawLines = textContent ? textContent.split(/\r?\n/) : ["(Empty Note)"];
          const lines: string[] = [];
          rawLines.forEach((l) => {
            if (l.length <= 26) lines.push(l);
            else lines.push(...(l.match(/.{1,26}(\s+|$)/g) || [l]).map((c) => c.trim()));
          });
          const boxWidth = 145;
          const headerHeight = 16;
          const lineHeight = 11;
          const padding = 6;
          const boxHeight = headerHeight + padding + Math.max(1, lines.length) * lineHeight + padding;
          const pdfX = Math.min(Math.max(0, note.x * scale), pdfWidth - boxWidth);
          const pdfY = Math.max(0, pdfHeight - note.y * scale - boxHeight);

          page.drawRectangle({
            x: pdfX,
            y: pdfY,
            width: boxWidth,
            height: boxHeight,
            color: rgb(0.95, 0.93, 0.99),
            opacity: 0.95,
            borderColor: rgb(0.3, 0.3, 0.3),
            borderWidth: 0.5,
          });
          page.drawText(`Note [${catLabel}]:`, {
            x: pdfX + padding,
            y: pdfY + boxHeight - 14,
            size: 8.5,
            font,
            color: rgb(0.1, 0.1, 0.1),
          });
          lines.forEach((lineText, idx) => {
            const lineY = pdfY + boxHeight - 14 - headerHeight - idx * lineHeight;
            if (lineY > pdfY + 2) {
              page.drawText(lineText, {
                x: pdfX + padding,
                y: lineY,
                size: 8,
                font,
                color: rgb(0.15, 0.15, 0.15),
              });
            }
          });
        });
      }

      const pdfBytes = await pdfDoc.save();
      const blob = new Blob([pdfBytes], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `Annotated_${file.name.replace(/\.[^/.]+$/, "")}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch {
      setExportError("Could not export annotated PDF. Ensure the document is not password-protected.");
    } finally {
      setIsExportingPdf(false);
    }
  };

  const exportStickyNotesSummary = () => {
    const hasPageSummaries = Object.values(pageSummaries).some((s) => s && s.trim());
    if (stickyNotes.length === 0 && !hasPageSummaries) return;
    let content = `DOCUMENT ANNOTATION SUMMARY\nDocument: ${file.name}\nDate: ${new Date().toLocaleString()}\n\n`;
    Object.entries(pageSummaries)
      .sort(([a], [b]) => Number(a) - Number(b))
      .forEach(([pNum, text]) => {
        if (text?.trim()) content += `PAGE ${pNum} SUMMARY:\n${text.trim()}\n\n`;
      });
    Array.from(new Set(stickyNotes.map((n) => n.pageNumber)))
      .sort((a, b) => a - b)
      .forEach((pNum) => {
        content += `PAGE ${pNum} STICKY NOTES:\n`;
        stickyNotes
          .filter((n) => n.pageNumber === pNum)
          .forEach((note, idx) => {
            const key = note.color && STICKY_COLOR_CONFIG[note.color] ? note.color : "yellow";
            content += `[${STICKY_COLOR_CONFIG[key].label.toUpperCase()}] #${idx + 1}: ${note.text?.trim() || "(Empty)"}\n`;
          });
        content += "\n";
      });

    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Notes_${file.name.replace(/\.[^/.]+$/, "")}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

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
    (hl) => !query || hl.keyword?.toLowerCase().includes(query) || `page ${hl.pageNumber}`.includes(query)
  );
  const filteredPageSummaries = Object.entries(pageSummaries).filter(
    ([pNum, txt]) => Boolean(txt?.trim()) && (!query || txt.toLowerCase().includes(query) || `page ${pNum}`.includes(query))
  );
  const hasAnyAnnotations =
    stickyNotes.length > 0 ||
    highlights.length > 0 ||
    Object.values(pageSummaries).some((s) => Boolean(s?.trim()));

  return (
    <div className="mt-8 flex justify-center" id="pdf-viewer-container">
      <GlassCard className="w-full relative flex flex-col items-center">
        <div className="flex flex-col w-full mb-5 gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3 w-full">
            <div className="flex flex-wrap items-center gap-2">
              <FileText className="h-4 w-4 text-violet-600 dark:text-violet-400" />
              <h3 className="text-sm font-black text-zinc-950 dark:text-white uppercase tracking-widest mr-2">
                Document Preview & Annotator
              </h3>

              <div className="flex items-center bg-zinc-100 dark:bg-zinc-900 p-1 rounded-lg border border-zinc-200 dark:border-zinc-800 gap-1">
                {(["sticky", "highlight", "batch"] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setAnnotationMode(mode)}
                    className={`px-3 py-1 text-[10px] font-bold uppercase tracking-wider rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                      annotationMode === mode
                        ? "bg-violet-600/20 text-violet-800 dark:text-violet-300 border border-violet-500/40"
                        : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white"
                    }`}
                  >
                    {mode === "sticky" ? "Sticky Notes" : mode === "highlight" ? "Highlight" : "Batch Match"}
                  </button>
                ))}
              </div>

              {annotationMode === "sticky" && (
                <div className="flex items-center gap-1.5 pl-2 border-l border-zinc-200 dark:border-zinc-700">
                  {Object.entries(STICKY_COLOR_CONFIG).map(([ckey, cval]) => (
                    <button
                      key={`sticky-color-${ckey}`}
                      type="button"
                      onClick={() => setDefaultStickyColor(ckey)}
                      className={`w-4 h-4 rounded-full border border-zinc-400/50 cursor-pointer ${
                        defaultStickyColor === ckey ? "scale-125 ring-2 ring-violet-500" : "opacity-65 hover:opacity-100"
                      }`}
                      style={{ backgroundColor: cval.dotColor }}
                      title={`New Note: ${cval.label}`}
                    />
                  ))}
                </div>
              )}

              {annotationMode === "highlight" && (
                <div className="flex items-center gap-1 pl-2 border-l border-zinc-200 dark:border-zinc-700">
                  {HIGHLIGHT_PALETTE.map((color) => (
                    <button
                      key={`pal-${color}`}
                      type="button"
                      onClick={() => setHighlightColor(color)}
                      className={`w-4 h-4 rounded-full border border-zinc-400/40 cursor-pointer ${
                        highlightColor === color ? "scale-125 ring-1 ring-violet-500" : "hover:scale-110"
                      }`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setVisibleStickyNotes((prev) => !prev)}
                className={`px-2.5 py-1.5 text-[10px] font-bold rounded-md border transition-colors cursor-pointer ${
                  visibleStickyNotes
                    ? "bg-violet-500/15 border-violet-500/35 text-violet-800 dark:text-violet-300"
                    : "border-zinc-200 dark:border-zinc-800 text-zinc-500"
                }`}
              >
                {visibleStickyNotes ? "Notes Visible" : "Notes Hidden"}
              </button>

              {result && (
                <button
                  type="button"
                  onClick={onTakeSnapshot}
                  className="px-3 py-1.5 flex items-center gap-1.5 text-[10px] font-bold uppercase rounded-md text-violet-800 dark:text-violet-300 bg-violet-500/15 border border-violet-500/35 hover:bg-violet-500/25 cursor-pointer whitespace-nowrap"
                >
                  <BookmarkPlus className="h-3.5 w-3.5" />
                  <span>Snapshot</span>
                </button>
              )}

              <button
                type="button"
                onClick={exportAnnotatedPdf}
                disabled={isExportingPdf}
                className="px-3 py-1.5 flex items-center gap-1.5 text-[10px] font-bold uppercase rounded-md text-purple-800 dark:text-purple-300 bg-purple-500/15 border border-purple-500/35 hover:bg-purple-500/25 disabled:opacity-40 cursor-pointer whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" />
                <span>{isExportingPdf ? "Exporting..." : "Export PDF"}</span>
              </button>

              {stickyNotes.length > 0 && (
                pendingNoteClear ? (
                  <div className="flex items-center gap-1 bg-rose-500/15 border border-rose-500/40 rounded-md px-2 py-1 text-[10px]">
                    <span className="font-bold text-rose-700 dark:text-rose-200">
                      {pendingNoteClear === "page" ? `Clear Page ${pageNumber}?` : `Clear All (${stickyNotes.length})?`}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setStickyNotes((prev) =>
                          pendingNoteClear === "page" ? prev.filter((n) => n.pageNumber !== pageNumber) : []
                        );
                        setPendingNoteClear(null);
                      }}
                      className="px-2 py-0.5 rounded bg-rose-600 text-white font-bold cursor-pointer"
                    >
                      Yes
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingNoteClear(null)}
                      className="px-1.5 py-0.5 rounded bg-zinc-700 text-white font-bold cursor-pointer"
                    >
                      No
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setPendingNoteClear("all")}
                    className="px-2.5 py-1.5 flex items-center gap-1 text-[10px] font-bold uppercase rounded-md text-rose-700 dark:text-rose-300 bg-rose-500/10 border border-rose-500/25 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Clear ({stickyNotes.length})
                  </button>
                )
              )}

              <div className="flex items-center gap-1 bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-1 rounded-lg">
                <button
                  type="button"
                  onClick={() => setPdfScale((p) => Math.max(0.4, Math.round((p - 0.1) * 10) / 10))}
                  disabled={pdfScale <= 0.4}
                  className="p-1 text-zinc-600 dark:text-zinc-300 disabled:opacity-30 cursor-pointer"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <span className="text-[10px] font-mono font-bold tabular-nums px-1 min-w-[38px] text-center">
                  {Math.round(pdfScale * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => setPdfScale((p) => Math.min(2.0, Math.round((p + 0.1) * 10) / 10))}
                  disabled={pdfScale >= 2.0}
                  className="p-1 text-zinc-600 dark:text-zinc-300 disabled:opacity-30 cursor-pointer"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setPdfScale(0.8)}
                  className="p-1 text-zinc-500 hover:text-violet-600 cursor-pointer"
                  title="Reset Zoom"
                >
                  <RotateCcw className="w-3 h-3" />
                </button>
              </div>

              {numPages && numPages > 1 && (
                <div className="flex items-center gap-1 bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-1 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setPageNumber((p) => Math.max(1, p - 1))}
                    disabled={pageNumber <= 1}
                    className="w-6 h-6 flex items-center justify-center rounded disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronUp className="h-3.5 w-3.5" />
                  </button>
                  <span className="text-[10px] font-mono font-bold tabular-nums px-1">
                    {pageNumber}/{numPages}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPageNumber((p) => Math.min(numPages, p + 1))}
                    disabled={pageNumber >= numPages}
                    className="w-6 h-6 flex items-center justify-center rounded disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronDown className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>

          {exportError && (
            <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-700 dark:text-rose-300 flex items-center justify-between">
              <span>{exportError}</span>
              <button type="button" onClick={() => setExportError(null)} className="cursor-pointer">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {(annotationMode === "batch" || activeBatchKeywords.length > 0) && (
            <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-900/70 border border-purple-500/30 text-left no-pdf-scan space-y-3">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs font-black text-zinc-950 dark:text-white uppercase tracking-wider">
                  <Wand2 className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                  <span>Batch Keyword Highlighter</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="relative flex-1 sm:w-64">
                    <input
                      type="text"
                      placeholder="Highlight skill across page..."
                      value={batchInput}
                      onFocus={() => setIsBatchSuggestOpen(true)}
                      onChange={(e) => {
                        setBatchInput(e.target.value);
                        setIsBatchSuggestOpen(true);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && batchInput.trim()) {
                          handleBatchHighlight(batchInput.trim());
                          setBatchInput("");
                          setIsBatchSuggestOpen(false);
                        }
                      }}
                      className="w-full bg-white dark:bg-zinc-950 border border-purple-500/30 rounded-lg px-3 py-1.5 text-xs text-zinc-950 dark:text-white placeholder-zinc-400 focus:outline-none focus:border-purple-500"
                    />
                    {isBatchSuggestOpen && (
                      <div className="absolute z-50 left-0 right-0 top-full mt-2 p-3 bg-white dark:bg-zinc-900 border border-purple-500/40 rounded-xl shadow-2xl max-h-60 overflow-y-auto space-y-2">
                        <div className="flex justify-between items-center text-[10px] font-bold text-purple-700 dark:text-purple-300 border-b border-zinc-200 dark:border-zinc-800 pb-1">
                          <span>Quick Suggestions</span>
                          <button type="button" onClick={() => setIsBatchSuggestOpen(false)} className="cursor-pointer">
                            Close
                          </button>
                        </div>
                        {Object.entries(getMatchedIndustrySkills(result?.targetRole, batchInput).skillsByCategory).map(
                          ([catName, skills]) => (
                            <div key={catName}>
                              <div className="text-[10px] font-bold text-zinc-500 uppercase mb-1">{catName}</div>
                              <div className="flex flex-wrap gap-1">
                                {skills.map((sk) => (
                                  <button
                                    key={sk}
                                    type="button"
                                    onClick={() => {
                                      handleBatchHighlight(sk);
                                      setBatchInput("");
                                      setIsBatchSuggestOpen(false);
                                    }}
                                    className="px-2 py-0.5 rounded bg-purple-500/10 border border-purple-500/30 text-purple-700 dark:text-purple-300 text-[10px] font-bold cursor-pointer"
                                  >
                                    {sk}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )
                        )}
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (batchInput.trim()) {
                        handleBatchHighlight(batchInput.trim());
                        setBatchInput("");
                        setIsBatchSuggestOpen(false);
                      }
                    }}
                    disabled={!batchInput.trim()}
                    className="px-3 py-1.5 bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold rounded-lg disabled:opacity-40 cursor-pointer whitespace-nowrap"
                  >
                    Highlight
                  </button>
                </div>
              </div>

              {result && (
                <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-zinc-200 dark:border-zinc-800">
                  <span className="text-[10px] font-bold text-zinc-500 flex items-center gap-1 mr-1">
                    <Tag className="w-3 h-3" /> Quick Terms:
                  </span>
                  {Array.from(
                    new Set([
                      ...(result.atsAnalysis?.jobKeywordsFound || []),
                      ...(result.skillGapReport || []).map((g) => g.skill),
                    ])
                  )
                    .slice(0, 8)
                    .map((kw) => {
                      const active = activeBatchKeywords.some(
                        (k) => k.keyword.toLowerCase() === kw.toLowerCase()
                      );
                      return (
                        <button
                          key={`chip-${kw}`}
                          type="button"
                          onClick={() => (active ? clearBatchHighlight(kw) : handleBatchHighlight(kw))}
                          className={`px-2 py-0.5 rounded text-[10px] font-bold border cursor-pointer ${
                            active
                              ? "bg-violet-600 text-white border-violet-600"
                              : "bg-white dark:bg-zinc-950 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800"
                          }`}
                        >
                          {kw}
                        </button>
                      );
                    })}
                  {activeBatchKeywords.length > 0 && (
                    <button
                      type="button"
                      onClick={clearAllBatchHighlights}
                      className="ml-auto text-[10px] font-bold text-rose-600 dark:text-rose-400 cursor-pointer"
                    >
                      Clear All
                    </button>
                  )}
                </div>
              )}

              {batchFeedback && (
                <div className="text-[11px] font-semibold text-purple-700 dark:text-purple-300">
                  {batchFeedback}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-col xl:flex-row w-full gap-4 items-start">
          <div className="w-full flex-grow space-y-3">
            <div className="bg-zinc-100 dark:bg-zinc-950/60 p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 w-full overflow-auto flex justify-center document-preview-container max-h-[600px] relative">
              <div
                id="pdf-page-container"
                className={`relative ${annotationMode === "sticky" ? "cursor-crosshair" : "cursor-text"}`}
                onMouseUp={(e) => {
                  if (annotationMode !== "highlight") return;
                  const target = e.target as HTMLElement;
                  if (target.closest(".sticky-note") || target.closest(".pdf-highlight")) return;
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
                  if (target.closest(".sticky-note") || target.closest(".pdf-highlight")) return;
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
                  .filter((h) => h.pageNumber === pageNumber && visibleHighlightColors.includes(h.color))
                  .map((hl, hlIdx) => (
                    <div key={`hl-${hl.id}-${hlIdx}`} className="absolute inset-0 pointer-events-none z-10">
                      {hl.rects.map((r, i) => (
                        <div
                          key={`hl-rect-${hl.id}-${i}`}
                          className="absolute mix-blend-multiply pdf-highlight pointer-events-auto cursor-pointer"
                          style={{ top: r.top, left: r.left, width: r.width, height: r.height, backgroundColor: hl.color }}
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
                      const colorKey = note.color && STICKY_COLOR_CONFIG[note.color] ? note.color : "yellow";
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
                                notes.map((n) => (n.id === note.id ? { ...n, isOpen: !n.isOpen } : n))
                              )
                            }
                          >
                            <span className="text-[10px] font-black uppercase tracking-wider">{conf.label}</span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setStickyNotes((notes) => notes.filter((n) => n.id !== note.id));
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
                                className={`w-full h-20 bg-transparent resize-none outline-none ${conf.textColor} text-xs ${conf.placeholderColor}`}
                                placeholder={`Type ${conf.label.toLowerCase()} note...`}
                                value={note.text}
                                onChange={(e) =>
                                  setStickyNotes((notes) =>
                                    notes.map((n) => (n.id === note.id ? { ...n, text: e.target.value } : n))
                                  )
                                }
                              />
                              <div className="flex items-center justify-end gap-1 pt-1 border-t border-black/10">
                                {Object.entries(STICKY_COLOR_CONFIG).map(([ckey, cval]) => (
                                  <button
                                    key={ckey}
                                    type="button"
                                    onClick={() =>
                                      setStickyNotes((notes) =>
                                        notes.map((n) => (n.id === note.id ? { ...n, color: ckey } : n))
                                      )
                                    }
                                    className={`w-3.5 h-3.5 rounded-full border border-black/20 cursor-pointer ${
                                      colorKey === ckey ? "scale-125 ring-1 ring-black/40" : "opacity-60"
                                    }`}
                                    style={{ backgroundColor: cval.dotColor }}
                                  />
                                ))}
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
                <span className="flex items-center gap-2">
                  <Notebook className="w-4 h-4 text-violet-600 dark:text-violet-400" />
                  Page {pageNumber} Notes
                </span>
                {pageSummaries[pageNumber]?.trim() && (
                  <span className="text-[10px] font-semibold text-violet-700 dark:text-violet-300 flex items-center gap-1">
                    <Check className="w-3 h-3" /> Saved
                  </span>
                )}
              </div>
              <textarea
                value={pageSummaries[pageNumber] || ""}
                onChange={(e) =>
                  setPageSummaries((prev) => ({ ...prev, [pageNumber]: e.target.value }))
                }
                placeholder={`Add notes for Page ${pageNumber}...`}
                className="w-full h-16 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl p-2.5 text-xs text-zinc-900 dark:text-zinc-200 placeholder-zinc-400 focus:outline-none focus:border-violet-500 resize-y"
              />
            </div>
          </div>

          {hasAnyAnnotations && (
            <div className="w-full xl:w-72 shrink-0 space-y-3">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Filter annotations..."
                  value={sidebarSearch}
                  onChange={(e) => setSidebarSearch(e.target.value)}
                  className="w-full bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl pl-8 pr-7 py-2 text-xs text-zinc-900 dark:text-white focus:outline-none focus:border-violet-500"
                />
                {sidebarSearch && (
                  <button
                    type="button"
                    onClick={() => setSidebarSearch("")}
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
                    {filteredStickyNotes.length + filteredHighlights.length + filteredPageSummaries.length} Annotations
                  </span>
                </div>
                <button
                  type="button"
                  onClick={exportStickyNotesSummary}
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
                  const key = note.color && STICKY_COLOR_CONFIG[note.color] ? note.color : "yellow";
                  const conf = STICKY_COLOR_CONFIG[key];
                  return (
                    <div
                      key={`sb-note-${note.id}-${idx}`}
                      onClick={() => setPageNumber(note.pageNumber)}
                      className="p-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800 text-left cursor-pointer hover:border-violet-500/40"
                    >
                      <div className="flex items-center justify-between text-[10px] font-bold mb-1">
                        <span>
                          {conf.label} · Page {note.pageNumber}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setStickyNotes((prev) => prev.filter((n) => n.id !== note.id));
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
                    onClick={() => setPageNumber(hl.pageNumber)}
                    className="p-2 rounded-xl bg-zinc-50 dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800 flex items-center justify-between text-[11px] cursor-pointer"
                  >
                    <span className="truncate font-semibold">
                      {hl.keyword ? `"${hl.keyword}"` : "Highlight"} · p.{hl.pageNumber}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setHighlights((prev) => prev.filter((h) => h.id !== hl.id));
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
                    {HIGHLIGHT_PALETTE.map((c) => {
                      const vis = visibleHighlightColors.includes(c);
                      return (
                        <button
                          key={c}
                          type="button"
                          onClick={() =>
                            setVisibleHighlightColors((prev) =>
                              prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]
                            )
                          }
                          className={`w-3 h-3 rounded-full cursor-pointer ${vis ? "ring-1 ring-violet-500" : "opacity-30"}`}
                          style={{ backgroundColor: c }}
                        />
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </GlassCard>
    </div>
  );
}
