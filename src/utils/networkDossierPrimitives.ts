import { PDFPage, PDFFont, RGB, rgb } from "pdf-lib";
import {
  CIRCLE_CONFIG,
  CircleCategory,
  EXECUTIVE_NETWORK_CONTACTS,
} from "../components/LinkedInConnectionNetwork";
import { sanitizeWinAnsi } from "./pdfTextHelpers";

export type DossierContact = (typeof EXECUTIVE_NETWORK_CONTACTS)[number];

export interface DossierPalette {
  navy: RGB;
  slate: RGB;
  muted: RGB;
  border: RGB;
  surface: RGB;
  surfaceDark: RGB;
  teal: RGB;
  blue: RGB;
  emerald: RGB;
  amber: RGB;
  white: RGB;
}

export interface DossierLayout {
  pageWidth: number;
  pageHeight: number;
  marginX: number;
  marginTop: number;
  marginBottom: number;
  contentWidth: number;
}

export interface DossierCursor {
  getPage: () => PDFPage;
  getY: () => number;
  setY: (nextY: number) => void;
  ensureSpace: (needed: number) => void;
  drawSectionHeading: (title: string, subtitle?: string) => void;
  regularFont: PDFFont;
  boldFont: PDFFont;
  palette: DossierPalette;
  layout: DossierLayout;
}

export const DOSSIER_LAYOUT: DossierLayout = {
  pageWidth: 612,
  pageHeight: 792,
  marginX: 40,
  marginTop: 42,
  marginBottom: 46,
  contentWidth: 612 - 40 * 2,
};

export function createDossierPalette(): DossierPalette {
  return {
    navy: rgb(0.04, 0.04, 0.05),
    slate: rgb(0.24, 0.24, 0.28),
    muted: rgb(0.45, 0.45, 0.5),
    border: rgb(0.86, 0.86, 0.9),
    surface: rgb(0.97, 0.96, 0.99),
    surfaceDark: rgb(0.04, 0.04, 0.06),
    teal: rgb(0.43, 0.16, 0.85), // Deep Violet primary accent
    blue: rgb(0.58, 0.2, 0.92), // Royal Purple secondary accent
    emerald: rgb(0.36, 0.13, 0.71), // Dark Violet high-trust accent
    amber: rgb(0.66, 0.33, 0.97), // Soft Lavender secondary accent
    white: rgb(1, 1, 1),
  };
}

export function hexToRgb(hex: string): RGB {
  const cleaned = hex.replace("#", "");
  if (cleaned.length !== 6) return rgb(0.43, 0.16, 0.85);
  const r = parseInt(cleaned.slice(0, 2), 16) / 255;
  const g = parseInt(cleaned.slice(2, 4), 16) / 255;
  const b = parseInt(cleaned.slice(4, 6), 16) / 255;
  if (!Number.isFinite(r) || !Number.isFinite(g) || !Number.isFinite(b)) {
    return rgb(0.43, 0.16, 0.85);
  }
  return rgb(r, g, b);
}

export function drawDossierCircleTable(
  cursor: DossierCursor,
  circleCats: CircleCategory[],
  byCircle: Record<CircleCategory, DossierContact[]>
): void {
  const { ensureSpace, getPage, getY, setY, regularFont, boldFont, palette, layout } = cursor;
  const { marginX, contentWidth } = layout;

  const rowH = 18;
  ensureSpace(rowH * (circleCats.length + 2));
  const page = getPage();
  let y = getY();

  page.drawRectangle({
    x: marginX,
    y: y - rowH,
    width: contentWidth,
    height: rowH,
    color: palette.navy,
  });
  page.drawText("INDUSTRY CIRCLE", { x: marginX + 8, y: y - 12, size: 7.5, font: boldFont, color: palette.white });
  page.drawText("CONTACTS", { x: marginX + 165, y: y - 12, size: 7.5, font: boldFont, color: palette.white });
  page.drawText("AVG MATCH", { x: marginX + 225, y: y - 12, size: 7.5, font: boldFont, color: palette.white });
  page.drawText("STRATEGIC FOCUS", { x: marginX + 290, y: y - 12, size: 7.5, font: boldFont, color: palette.white });
  y -= rowH;

  circleCats.forEach((cat, idx) => {
    const group = byCircle[cat];
    const avg = group.length
      ? Math.round(group.reduce((s, c) => s + c.referralScore, 0) / group.length)
      : 0;
    page.drawRectangle({
      x: marginX,
      y: y - rowH,
      width: contentWidth,
      height: rowH,
      color: idx % 2 === 0 ? palette.surface : palette.white,
      borderColor: palette.border,
      borderWidth: 0.4,
    });
    page.drawText(sanitizeWinAnsi(CIRCLE_CONFIG[cat].label), {
      x: marginX + 8,
      y: y - 12,
      size: 8,
      font: boldFont,
      color: palette.navy,
    });
    page.drawText(`${group.length}`, {
      x: marginX + 178,
      y: y - 12,
      size: 8,
      font: regularFont,
      color: palette.slate,
    });
    page.drawText(`${avg}%`, {
      x: marginX + 235,
      y: y - 12,
      size: 8,
      font: boldFont,
      color: palette.teal,
    });
    const desc = sanitizeWinAnsi(CIRCLE_CONFIG[cat].description);
    page.drawText(desc.length > 52 ? `${desc.slice(0, 50)}..` : desc, {
      x: marginX + 290,
      y: y - 12,
      size: 7.5,
      font: regularFont,
      color: palette.muted,
    });
    y -= rowH;
  });

  setY(y);
}

export function drawDossierFooters(
  pages: PDFPage[],
  cursor: Pick<DossierCursor, "regularFont" | "palette" | "layout">,
  candidateName: string,
  credentialId: string
): void {
  const { regularFont, palette, layout } = cursor;
  const { marginX, pageWidth } = layout;
  const totalPages = pages.length;

  pages.forEach((p, idx) => {
    p.drawLine({
      start: { x: marginX, y: 30 },
      end: { x: pageWidth - marginX, y: 30 },
      thickness: 0.5,
      color: palette.border,
    });
    p.drawText(`Executive Network & Trust Dossier  |  ${candidateName} (${credentialId})`, {
      x: marginX,
      y: 18,
      size: 7.5,
      font: regularFont,
      color: palette.muted,
    });
    const pageLabel = `Page ${idx + 1} of ${totalPages}`;
    const plW = regularFont.widthOfTextAtSize(pageLabel, 7.5);
    p.drawText(pageLabel, {
      x: pageWidth - marginX - plW,
      y: 18,
      size: 7.5,
      font: regularFont,
      color: palette.muted,
    });
  });
}
