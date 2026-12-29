import { wrapWinAnsiText as wrapText } from "./pdfTextHelpers";
import type { DossierCursor } from "./networkDossierSections";

export interface DossierTrustFactor {
  name: string;
  score: number;
  weight?: string;
  status?: string;
}

export function drawDossierHeaderAndKpis(
  cursor: DossierCursor,
  params: {
    candidateName: string;
    targetRole: string;
    cleanHandle: string;
    credentialId: string;
    generatedAt: string;
    effectiveScore: number;
    resolvedTier: string;
    isLiveVerified: boolean;
    contactsCount: number;
    firstDegreeCount: number;
    secondDegreeCount: number;
    avgReferralScore: number;
    safeAtsScore: number | null;
  }
): void {
  const { layout, palette, boldFont, regularFont } = cursor;
  const { marginX, contentWidth } = layout;
  const page = cursor.getPage();
  let y = cursor.getY();

  const bannerHeight = 84;
  page.drawRectangle({
    x: marginX,
    y: y - bannerHeight,
    width: contentWidth,
    height: bannerHeight,
    color: palette.surfaceDark,
    borderColor: palette.teal,
    borderWidth: 1.2,
  });

  page.drawText("LINKEDIN PROFESSIONAL NETWORK & TRUST DOSSIER", {
    x: marginX + 16,
    y: y - 22,
    size: 8.5,
    font: boldFont,
    color: palette.teal,
  });

  page.drawText(params.candidateName, {
    x: marginX + 16,
    y: y - 42,
    size: 17,
    font: boldFont,
    color: palette.white,
  });

  page.drawText(`${params.targetRole}  |  linkedin.com/${params.cleanHandle}`, {
    x: marginX + 16,
    y: y - 59,
    size: 9,
    font: regularFont,
    color: palette.border,
  });

  page.drawText(`Credential ID: ${params.credentialId}  |  Generated: ${params.generatedAt}`, {
    x: marginX + 16,
    y: y - 74,
    size: 8,
    font: regularFont,
    color: palette.muted,
  });

  const scoreBoxW = 114;
  const scoreBoxH = 60;
  const scoreBoxX = marginX + contentWidth - scoreBoxW - 14;
  const scoreBoxY = y - bannerHeight + 12;
  page.drawRectangle({
    x: scoreBoxX,
    y: scoreBoxY,
    width: scoreBoxW,
    height: scoreBoxH,
    color: palette.surfaceDark,
    borderColor: palette.teal,
    borderWidth: 1,
  });

  const scoreStr = `${params.effectiveScore}%`;
  const scoreW = boldFont.widthOfTextAtSize(scoreStr, 22);
  page.drawText(scoreStr, {
    x: scoreBoxX + (scoreBoxW - scoreW) / 2,
    y: scoreBoxY + 29,
    size: 22,
    font: boldFont,
    color: palette.white,
  });
  const labelStr = "TRUST SCORE";
  const labelW = boldFont.widthOfTextAtSize(labelStr, 7.5);
  page.drawText(labelStr, {
    x: scoreBoxX + (scoreBoxW - labelW) / 2,
    y: scoreBoxY + 14,
    size: 7.5,
    font: boldFont,
    color: palette.teal,
  });

  y -= bannerHeight + 14;

  const kpiGap = 10;
  const kpiW = (contentWidth - kpiGap * 3) / 4;
  const kpiH = 44;

  const kpis = [
    {
      label: "CREDIBILITY TIER",
      value:
        params.resolvedTier.length > 22
          ? `${params.resolvedTier.slice(0, 20)}..`
          : params.resolvedTier,
      sub: params.isLiveVerified ? "Live Audited" : "Baseline Readiness",
      accent: palette.teal,
    },
    {
      label: "WARM NETWORK",
      value: `${params.contactsCount} Contacts`,
      sub: `${params.firstDegreeCount} 1st-Deg  /  ${params.secondDegreeCount} 2nd-Deg`,
      accent: palette.blue,
    },
    {
      label: "AVG REFERRAL MATCH",
      value: `${params.avgReferralScore}%`,
      sub: "Across 5 Industry Circles",
      accent: palette.emerald,
    },
    {
      label: "EXECUTIVE FIT",
      value:
        params.safeAtsScore !== null
          ? `${params.safeAtsScore}% ATS`
          : `${params.effectiveScore}% Trust`,
      sub: "Cross-Vector Signal",
      accent: palette.amber,
    },
  ];

  kpis.forEach((kpi, idx) => {
    const kx = marginX + idx * (kpiW + kpiGap);
    page.drawRectangle({
      x: kx,
      y: y - kpiH,
      width: kpiW,
      height: kpiH,
      color: palette.surface,
      borderColor: palette.border,
      borderWidth: 0.8,
    });
    page.drawText(kpi.label, { x: kx + 8, y: y - 12, size: 6.8, font: boldFont, color: palette.muted });
    page.drawText(kpi.value, { x: kx + 8, y: y - 26, size: 10, font: boldFont, color: palette.navy });
    page.drawText(kpi.sub, { x: kx + 8, y: y - 38, size: 7, font: regularFont, color: kpi.accent });
  });

  cursor.setY(y - (kpiH + 14));
}

export function drawDossierTrustBreakdown(
  cursor: DossierCursor,
  trustFactors: DossierTrustFactor[],
  summaryNotes: string[]
): void {
  const { layout, palette, boldFont, regularFont } = cursor;
  const { marginX, contentWidth } = layout;

  cursor.drawSectionHeading(
    "1. Trust Credibility Vector Breakdown",
    "Audited alignment across identity, seniority, work tenure, endorsements, and academic credentials."
  );

  const colW = (contentWidth - 12) / 2;
  const cardH = 38;
  for (let i = 0; i < trustFactors.length; i += 2) {
    cursor.ensureSpace(cardH + 8);
    const page = cursor.getPage();
    const y = cursor.getY();
    for (let c = 0; c < 2; c++) {
      const tf = trustFactors[i + c];
      if (!tf) continue;
      const fx = marginX + c * (colW + 12);
      const fy = y - cardH;
      page.drawRectangle({
        x: fx,
        y: fy,
        width: colW,
        height: cardH,
        color: palette.surface,
        borderColor: palette.border,
        borderWidth: 0.75,
      });

      const titleText = tf.name.length > 30 ? `${tf.name.slice(0, 28)}..` : tf.name;
      page.drawText(titleText, { x: fx + 10, y: fy + 24, size: 8.5, font: boldFont, color: palette.navy });

      const scoreBadge = `${tf.score}%${tf.weight ? ` (${tf.weight})` : ""}`;
      const badgeW = boldFont.widthOfTextAtSize(scoreBadge, 8.5);
      page.drawText(scoreBadge, {
        x: fx + colW - badgeW - 10,
        y: fy + 24,
        size: 8.5,
        font: boldFont,
        color: tf.score >= 85 ? palette.emerald : tf.score >= 70 ? palette.blue : palette.amber,
      });

      const barW = colW - 20;
      const barY = fy + 10;
      page.drawRectangle({ x: fx + 10, y: barY, width: barW, height: 6, color: palette.border });
      page.drawRectangle({
        x: fx + 10,
        y: barY,
        width: Math.max(6, (barW * tf.score) / 100),
        height: 6,
        color: tf.score >= 85 ? palette.teal : palette.blue,
      });
    }
    cursor.setY(y - (cardH + 8));
  }

  for (const note of summaryNotes) {
    const lines = wrapText(note, contentWidth - 16, regularFont, 8.5);
    const boxH = lines.length * 11 + 10;
    cursor.ensureSpace(boxH + 6);
    const page = cursor.getPage();
    const y = cursor.getY();
    page.drawRectangle({
      x: marginX,
      y: y - boxH,
      width: contentWidth,
      height: boxH,
      color: palette.surface,
      borderColor: palette.border,
      borderWidth: 0.7,
    });
    let lineY = y - 13;
    for (const ln of lines) {
      page.drawText(ln, { x: marginX + 8, y: lineY, size: 8.5, font: regularFont, color: palette.slate });
      lineY -= 11;
    }
    cursor.setY(y - (boxH + 6));
  }
}
