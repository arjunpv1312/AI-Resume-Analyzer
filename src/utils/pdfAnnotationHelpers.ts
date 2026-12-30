import { sanitizeWinAnsi } from "./pdfTextHelpers";
import { sanitizeDownloadFilenameStem, triggerBlobDownload } from "./fileDownload";
import {
  HIGHLIGHT_PALETTE,
  STICKY_COLOR_CONFIG,
  getMatchedIndustrySkills,
  type HighlightData,
  type StickyNoteData,
} from "./pdfAnnotationTaxonomy";

export {
  HIGHLIGHT_PALETTE,
  STICKY_COLOR_CONFIG,
  getMatchedIndustrySkills,
  type HighlightData,
  type StickyNoteData,
};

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

    if (!Array.isArray(h.rects)) return;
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
