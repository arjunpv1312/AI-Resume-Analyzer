import { rgb } from "pdf-lib";
import {
  CIRCLE_CONFIG,
  CircleCategory,
} from "../components/LinkedInConnectionNetwork";
import { sanitizeWinAnsi, wrapWinAnsiText as wrapText } from "./pdfTextHelpers";
import {
  DOSSIER_LAYOUT,
  createDossierPalette,
  drawDossierCircleTable,
  drawDossierFooters,
  hexToRgb,
  type DossierContact,
  type DossierCursor,
  type DossierLayout,
  type DossierPalette,
} from "./networkDossierPrimitives";

export {
  DOSSIER_LAYOUT,
  createDossierPalette,
  drawDossierCircleTable,
  drawDossierFooters,
  type DossierContact,
  type DossierCursor,
  type DossierLayout,
  type DossierPalette,
};

export function clampDossierScore(value: unknown, fallback = 0): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(0, Math.min(100, Math.round(num)));
}

export function drawDossierNetworkDiagram(
  cursor: DossierCursor,
  circleCats: CircleCategory[],
  byCircle: Record<CircleCategory, DossierContact[]>
): void {
  if (circleCats.length === 0) return;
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

