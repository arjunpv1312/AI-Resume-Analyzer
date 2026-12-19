import { sanitizeWinAnsi } from "./pdfTextHelpers";
import { sanitizeDownloadFilenameStem, triggerBlobDownload } from "./fileDownload";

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

export const HIGHLIGHT_PALETTE = [
  "rgba(126, 34, 206, 0.35)",
  "rgba(168, 85, 247, 0.35)",
  "rgba(76, 29, 149, 0.32)",
  "rgba(225, 29, 72, 0.32)",
];

const INDUSTRY_SKILL_DATABASE: Record<
  string,
  { category: string; skills: string[] }[]
> = {
  software: [
    {
      category: "Frontend & Web",
      skills: [
        "TypeScript",
        "React",
        "Next.js",
        "Vue.js",
        "Tailwind CSS",
        "GraphQL",
      ],
    },
    {
      category: "Backend & APIs",
      skills: [
        "Node.js",
        "Python",
        "Go",
        "Java",
        "REST APIs",
        "Microservices",
      ],
    },
    {
      category: "Cloud & Infrastructure",
      skills: [
        "AWS",
        "Kubernetes",
        "Docker",
        "Terraform",
        "CI/CD",
        "PostgreSQL",
      ],
    },
  ],
  data: [
    {
      category: "AI & ML",
      skills: [
        "PyTorch",
        "TensorFlow",
        "Scikit-Learn",
        "LLMs",
        "NLP",
        "LangChain",
      ],
    },
    {
      category: "Data Engineering",
      skills: [
        "Python",
        "SQL",
        "Apache Spark",
        "Airflow",
        "Snowflake",
        "BigQuery",
      ],
    },
  ],
  product: [
    {
      category: "Product Delivery",
      skills: ["Product Roadmap", "User Research", "Agile", "OKRs", "PRDs"],
    },
    {
      category: "Growth & Analytics",
      skills: ["KPI Tracking", "A/B Testing", "Funnel Optimization", "SQL"],
    },
  ],
  finance: [
    {
      category: "Financial Analysis",
      skills: [
        "Financial Modeling",
        "Valuation",
        "EBITDA",
        "DCF Modeling",
        "Forecasting",
      ],
    },
  ],
  leadership: [
    {
      category: "Executive Management",
      skills: [
        "P&L Management",
        "Strategic Planning",
        "Change Management",
        "Governance",
      ],
    },
  ],
};

export function getMatchedIndustrySkills(
  targetRole?: string,
  inputQuery?: string
) {
  const roleLower = (targetRole || "").toLowerCase();
  let key = "software";
  if (
    roleLower.includes("data") ||
    roleLower.includes("machine") ||
    roleLower.includes("ai")
  ) {
    key = "data";
  } else if (roleLower.includes("product") || roleLower.includes("program")) {
    key = "product";
  } else if (roleLower.includes("finan") || roleLower.includes("account")) {
    key = "finance";
  } else if (
    roleLower.includes("director") ||
    roleLower.includes("vp") ||
    roleLower.includes("chief")
  ) {
    key = "leadership";
  }

  const db = INDUSTRY_SKILL_DATABASE[key] || INDUSTRY_SKILL_DATABASE.software;
  const matchedMap: Record<string, string[]> = {};
  const query = (inputQuery || "").toLowerCase().trim();

  db.forEach((cat) => {
    const filtered = cat.skills.filter(
      (sk) => !query || sk.toLowerCase().includes(query)
    );
    if (filtered.length > 0) matchedMap[cat.category] = filtered;
  });

  return { skillsByCategory: matchedMap };
}

export function findKeywordRectsInContainer(
  containerEl: HTMLElement,
  keyword: string
): { top: number; left: number; width: number; height: number }[] {
  if (!keyword || !keyword.trim() || !containerEl) return [];
  const containerRect = containerEl.getBoundingClientRect();
  const rects: { top: number; left: number; width: number; height: number }[] =
    [];
  const lowerKeyword = keyword.toLowerCase().trim();
  const treeWalker = document.createTreeWalker(
    containerEl,
    NodeFilter.SHOW_TEXT,
    null
  );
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
}

export async function exportAnnotatedPdfDocument(params: {
  file: File;
  highlights: HighlightData[];
  stickyNotes: StickyNoteData[];
  visibleHighlightColors: string[];
  visibleStickyNotes: boolean;
}): Promise<void> {
  const {
    file,
    highlights,
    stickyNotes,
    visibleHighlightColors,
    visibleStickyNotes,
  } = params;

  const { PDFDocument, rgb, StandardFonts } = await import("pdf-lib");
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
    const match = h.color.match(
      /rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/
    );
    const colorObj = match
      ? rgb(
          parseInt(match[1], 10) / 255,
          parseInt(match[2], 10) / 255,
          parseInt(match[3], 10) / 255
        )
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
      const colorKey =
        note.color && STICKY_COLOR_CONFIG[note.color] ? note.color : "yellow";
      const catLabel = sanitizeWinAnsi(STICKY_COLOR_CONFIG[colorKey].label);
      const textContent = note.text ? note.text.trim() : "";
      const rawLines = textContent ? textContent.split(/\r?\n/) : ["(Empty Note)"];
      const lines: string[] = [];
      rawLines.forEach((l) => {
        const safeLine = sanitizeWinAnsi(l);
        if (!safeLine) return;
        if (safeLine.length <= 26) lines.push(safeLine);
        else {
          lines.push(
            ...(safeLine.match(/.{1,26}(\s+|$)/g) || [safeLine]).map((c) =>
              c.trim()
            )
          );
        }
      });
      if (lines.length === 0) lines.push("(Empty Note)");

      const boxWidth = 145;
      const headerHeight = 16;
      const lineHeight = 11;
      const padding = 6;
      const boxHeight =
        headerHeight + padding + Math.max(1, lines.length) * lineHeight + padding;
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
  const stem = sanitizeDownloadFilenameStem(
    file.name.replace(/\.[^/.]+$/, ""),
    "document"
  );
  triggerBlobDownload(blob, `Annotated_${stem}.pdf`);
}

export function buildAnnotationsSummaryText(params: {
  fileName: string;
  pageSummaries: Record<number, string>;
  stickyNotes: StickyNoteData[];
}): string {
  const { fileName, pageSummaries, stickyNotes } = params;
  let content = `DOCUMENT ANNOTATION SUMMARY\nDocument: ${fileName}\nDate: ${new Date().toLocaleString()}\n\n`;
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
          const key =
            note.color && STICKY_COLOR_CONFIG[note.color] ? note.color : "yellow";
          content += `[${STICKY_COLOR_CONFIG[key].label.toUpperCase()}] #${
            idx + 1
          }: ${note.text?.trim() || "(Empty)"}\n`;
        });
      content += "\n";
    });
  return content;
}
