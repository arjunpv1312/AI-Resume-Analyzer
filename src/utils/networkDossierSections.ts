import { PDFPage, PDFFont, RGB, rgb } from "pdf-lib";
import {
  CIRCLE_CONFIG,
  CircleCategory,
  EXECUTIVE_NETWORK_CONTACTS,
} from "../components/LinkedInConnectionNetwork";
import { sanitizeWinAnsi, wrapWinAnsiText as wrapText } from "./pdfTextHelpers";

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

export function clampDossierScore(value: unknown, fallback = 0): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(0, Math.min(100, Math.round(num)));
}

function hexToRgb(hex: string): RGB {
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

export function drawDossierNetworkDiagram(
  cursor: DossierCursor,
  circleCats: CircleCategory[],
  byCircle: Record<CircleCategory, DossierContact[]>
): void {
  const { ensureSpace, getPage, getY, setY, regularFont, boldFont, palette, layout } = cursor;
  const { marginX, pageWidth, contentWidth } = layout;

  const diagramH = 228;
  ensureSpace(diagramH + 14);
  const page = getPage();
  const y = getY();

  // Dark canvas backdrop for sharp graph readability
  page.drawRectangle({
    x: marginX,
    y: y - diagramH,
    width: contentWidth,
    height: diagramH,
    color: palette.surfaceDark,
    borderColor: palette.teal,
    borderWidth: 0.9,
  });

  const centerX = marginX + contentWidth / 2;
  const centerY = y - diagramH / 2 + 6;
  const hubRadiusDist = 66;
  const contactRadiusDist = 104;

  // Compute hub positions symmetrically around center
  const hubCoords: Record<CircleCategory, { x: number; y: number; angle: number }> = {} as any;
  circleCats.forEach((cat, idx) => {
    const angle = -Math.PI / 2 + (idx * 2 * Math.PI) / circleCats.length;
    const hx = centerX + Math.cos(angle) * (hubRadiusDist * 1.35);
    const hy = centerY + Math.sin(angle) * (hubRadiusDist * 0.95);
    hubCoords[cat] = { x: hx, y: hy, angle };
  });

  // Draw Candidate -> Hub lines
  circleCats.forEach((cat) => {
    const hub = hubCoords[cat];
    page.drawLine({
      start: { x: centerX, y: centerY },
      end: { x: hub.x, y: hub.y },
      thickness: 1.4,
      color: rgb(0.49, 0.23, 0.93),
    });
  });

  // Draw Contacts clustered near their Circle Hub
  circleCats.forEach((cat) => {
    const hub = hubCoords[cat];
    const group = byCircle[cat];
    const spread = 0.44;
    group.forEach((contact, idx) => {
      const offset = group.length === 1 ? 0 : (idx - (group.length - 1) / 2) * spread;
      const cAngle = hub.angle + offset;
      const cx = centerX + Math.cos(cAngle) * (contactRadiusDist * 1.48);
      const cy = centerY + Math.sin(cAngle) * (contactRadiusDist * 0.92);

      page.drawLine({
        start: { x: hub.x, y: hub.y },
        end: { x: cx, y: cy },
        thickness: contact.degree === "1st" ? 1.1 : 0.7,
        color:
          contact.degree === "1st"
            ? rgb(0.55, 0.36, 0.96)
            : rgb(0.75, 0.52, 0.99),
      });

      page.drawCircle({
        x: cx,
        y: cy,
        size: contact.degree === "1st" ? 6.5 : 5.2,
        color: rgb(0.05, 0.05, 0.08),
        borderColor:
          contact.degree === "1st"
            ? rgb(0.55, 0.36, 0.96)
            : rgb(0.75, 0.52, 0.99),
        borderWidth: 1.4,
      });

      const labelText = sanitizeWinAnsi(`${contact.name} (${contact.company})`);
      const labelSize = 6.3;
      const lw = regularFont.widthOfTextAtSize(labelText, labelSize);
      const isRightSide = cx >= centerX;
      const lx = isRightSide ? cx + 9 : cx - lw - 9;
      page.drawText(labelText, {
        x: Math.max(marginX + 6, Math.min(pageWidth - marginX - lw - 6, lx)),
        y: cy - 2,
        size: labelSize,
        font: regularFont,
        color: rgb(0.9, 0.9, 0.94),
      });
    });
  });

  // Draw Hub Nodes over edges
  circleCats.forEach((cat) => {
    const hub = hubCoords[cat];
    const hubColor = hexToRgb(CIRCLE_CONFIG[cat].color);
    page.drawCircle({
      x: hub.x,
      y: hub.y,
      size: 10,
      color: rgb(0.07, 0.07, 0.1),
      borderColor: hubColor,
      borderWidth: 1.8,
    });
    const shortHub = sanitizeWinAnsi(CIRCLE_CONFIG[cat].label.split(" ")[0]);
    const hw = boldFont.widthOfTextAtSize(shortHub, 6.2);
    page.drawText(shortHub, {
      x: hub.x - hw / 2,
      y: hub.y - 2,
      size: 6.2,
      font: boldFont,
      color: hubColor,
    });
  });

  // Draw Candidate Center Node on top
  page.drawCircle({
    x: centerX,
    y: centerY,
    size: 16,
    color: rgb(0.14, 0.07, 0.28),
    borderColor: palette.teal,
    borderWidth: 2.2,
  });
  const youW = boldFont.widthOfTextAtSize("YOU", 7.5);
  page.drawText("YOU", {
    x: centerX - youW / 2,
    y: centerY - 2.5,
    size: 7.5,
    font: boldFont,
    color: rgb(0.84, 0.74, 0.99),
  });

  // Diagram Legend Bar at bottom inside dark frame
  page.drawText(
    "Legend:  Deep Violet Center = Candidate   |   Violet Node = 1st-Degree Direct   |   Lavender Node = 2nd-Degree Warm Intro   |   Ring = Circle Hub",
    {
      x: marginX + 12,
      y: y - diagramH + 9,
      size: 6.5,
      font: regularFont,
      color: rgb(0.7, 0.7, 0.78),
    }
  );

  setY(y - diagramH - 12);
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

export function drawDossierReferralPlaybook(
  cursor: DossierCursor,
  contacts: DossierContact[]
): void {
  const { ensureSpace, getPage, getY, setY, drawSectionHeading, regularFont, boldFont, palette, layout } = cursor;
  const { marginX, contentWidth } = layout;

  setY(getY() - 10);
  drawSectionHeading(
    "3. Ranked Referral Pathways & Warm Intro Playbook",
    "Prioritized executive contacts ordered by referral match score, mutual connections, and tailored outreach notes."
  );

  for (let i = 0; i < contacts.length; i++) {
    const c = contacts[i];
    const introLines = wrapText(
      `Warm Path: ${c.warmIntroVia || "Direct"}  |  Hiring Signal: ${c.hiringStatus}`,
      contentWidth - 20,
      regularFont,
      8
    );
    const noteLines = wrapText(
      `Outreach Draft: "${c.suggestedNote}"`,
      contentWidth - 20,
      regularFont,
      7.8
    );
    const blockH = 26 + introLines.length * 10.5 + noteLines.length * 10 + 8;

    ensureSpace(blockH + 8);
    const page = getPage();
    const y = getY();

    page.drawRectangle({
      x: marginX,
      y: y - blockH,
      width: contentWidth,
      height: blockH,
      color: i % 2 === 0 ? palette.surface : palette.white,
      borderColor: palette.border,
      borderWidth: 0.7,
    });

    page.drawRectangle({
      x: marginX,
      y: y - blockH,
      width: 3.5,
      height: blockH,
      color: c.degree === "1st" ? palette.emerald : palette.amber,
    });

    const headerTitle = sanitizeWinAnsi(`${i + 1}. ${c.name} — ${c.role} at ${c.company}`);
    page.drawText(headerTitle, {
      x: marginX + 10,
      y: y - 14,
      size: 9,
      font: boldFont,
      color: palette.navy,
    });

    const rightTag = sanitizeWinAnsi(
      `${c.degree} Degree  |  ${CIRCLE_CONFIG[c.circle].label.split(" ")[0]}  |  ${c.referralScore}% Match`
    );
    const tagW = boldFont.widthOfTextAtSize(rightTag, 8);
    page.drawText(rightTag, {
      x: marginX + contentWidth - tagW - 10,
      y: y - 14,
      size: 8,
      font: boldFont,
      color: c.degree === "1st" ? palette.emerald : palette.amber,
    });

    let cursorY = y - 27;
    for (const ln of introLines) {
      page.drawText(ln, {
        x: marginX + 10,
        y: cursorY,
        size: 8,
        font: boldFont,
        color: palette.slate,
      });
      cursorY -= 10.5;
    }
    for (const ln of noteLines) {
      page.drawText(ln, {
        x: marginX + 10,
        y: cursorY,
        size: 7.8,
        font: regularFont,
        color: palette.muted,
      });
      cursorY -= 10;
    }

    setY(y - blockH - 7);
  }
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
