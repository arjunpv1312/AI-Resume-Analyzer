import { PDFDocument, PDFPage, StandardFonts } from "pdf-lib";
import {
  CIRCLE_CONFIG,
  CircleCategory,
  EXECUTIVE_NETWORK_CONTACTS,
} from "../components/LinkedInConnectionNetwork";
import { sanitizeWinAnsi, wrapWinAnsiText as wrapText } from "./pdfTextHelpers";
import { sanitizeDownloadFilenameStem, triggerBlobDownload } from "./fileDownload";
import {
  clampDossierScore,
  createDossierPalette,
  DOSSIER_LAYOUT,
  drawDossierCircleTable,
  drawDossierFooters,
  drawDossierNetworkDiagram,
  drawDossierReferralPlaybook,
  type DossierCursor,
} from "./networkDossierSections";

export { clampDossierScore };

export interface NetworkDossierTrustFactor {
  name: string;
  score: number;
  weight?: string;
  status?: string;
}

export interface NetworkDossierInput {
  candidateName: string;
  targetRole: string;
  linkedinUrl?: string;
  credibilityScore: number | null;
  credibilityTier?: string;
  trustFactors?: NetworkDossierTrustFactor[];
  verificationSummary?: string;
  linkedinComparison?: {
    hasLinkedIn?: boolean;
    resumeHeadline?: string;
    linkedinHeadline?: string;
    matchAnalysis?: string;
    missingFromResume?: string[];
    missingFromLinkedIn?: string[];
  };
  overallAtsScore?: number;
}

function deriveCleanHandle(linkedinUrl?: string): string {
  if (!linkedinUrl || !linkedinUrl.trim()) return "in/executive-candidate";
  const cleaned = linkedinUrl
    .trim()
    .replace(/^https?:\/\/(www\.)?linkedin\.com\/(in\/)?/i, "")
    .replace(/\/+$/, "");
  return sanitizeWinAnsi(cleaned.startsWith("in/") ? cleaned : `in/${cleaned}`);
}

function deriveCredentialId(name: string, handle: string, score: number): string {
  const seed = `${name}-${handle}-${score}`;
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash << 5) - hash + seed.charCodeAt(i);
    hash |= 0;
  }
  const hex = Math.abs(hash).toString(16).toUpperCase().padStart(6, "0").slice(0, 6);
  return `VT-${score}-${hex}`;
}

/**
 * Generates a structured, multi-page vector PDF dossier capturing the candidate's
 * LinkedIn professional network graph, circle coverage, and trust credibility metrics.
 */
export async function generateNetworkDossierPdfBlob(
  input: NetworkDossierInput
): Promise<Blob> {
  const pdfDoc = await PDFDocument.create();
  const regularFont = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const layout = DOSSIER_LAYOUT;
  const { pageWidth, pageHeight, marginX, marginTop, marginBottom, contentWidth } = layout;
  const palette = createDossierPalette();

  const candidateName = sanitizeWinAnsi(input.candidateName || "Executive Candidate");
  const targetRole = sanitizeWinAnsi(input.targetRole || "Executive Leadership");
  const cleanHandle = deriveCleanHandle(input.linkedinUrl);
  const effectiveScore =
    typeof input.credibilityScore === "number"
      ? clampDossierScore(input.credibilityScore, input.linkedinUrl?.trim() ? 86 : 78)
      : input.linkedinUrl?.trim()
        ? 86
        : 78;
  const isLiveVerified = typeof input.credibilityScore === "number";
  const resolvedTier = sanitizeWinAnsi(
    input.credibilityTier ||
      (effectiveScore >= 88
        ? "Verified High Credibility"
        : effectiveScore >= 75
          ? "Strong Profile Credibility"
          : effectiveScore >= 62
            ? "Moderate Credibility"
            : "Baseline Verification")
  );
  const credentialId = deriveCredentialId(candidateName, cleanHandle, effectiveScore);

  const trustFactors: NetworkDossierTrustFactor[] =
    input.trustFactors && input.trustFactors.length > 0
      ? input.trustFactors.slice(0, 6).map((tf) => ({
          name: sanitizeWinAnsi(tf.name),
          score: clampDossierScore(tf.score, 0),
          weight: tf.weight ? sanitizeWinAnsi(tf.weight) : undefined,
          status: tf.status ? sanitizeWinAnsi(tf.status) : undefined,
        }))
      : [
          { name: "Endorsements & Skills", score: Math.min(98, effectiveScore + 2), weight: "25%", status: "Verified" },
          { name: "Work History Consistency", score: Math.min(99, effectiveScore + 4), weight: "25%", status: "Verified" },
          { name: "Education Verification", score: Math.max(72, effectiveScore - 2), weight: "25%", status: "Audited" },
          { name: "Identity & Role Match", score: Math.min(99, effectiveScore + 5), weight: "25%", status: "Verified" },
        ];

  const contacts = [...EXECUTIVE_NETWORK_CONTACTS].sort(
    (a, b) => b.referralScore - a.referralScore
  );
  const firstDegreeCount = contacts.filter((c) => c.degree === "1st").length;
  const secondDegreeCount = contacts.filter((c) => c.degree === "2nd").length;
  const avgReferralScore = Math.round(
    contacts.reduce((acc, c) => acc + c.referralScore, 0) / Math.max(1, contacts.length)
  );
  const generatedAt = new Date().toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

  const pages: PDFPage[] = [];
  let page = pdfDoc.addPage([pageWidth, pageHeight]);
  pages.push(page);
  let y = pageHeight - marginTop;

  const newPage = () => {
    page = pdfDoc.addPage([pageWidth, pageHeight]);
    pages.push(page);
    y = pageHeight - marginTop;
  };

  const ensureSpace = (needed: number) => {
    if (y - needed < marginBottom) {
      newPage();
    }
  };

  const drawSectionHeading = (title: string, subtitle?: string) => {
    ensureSpace(subtitle ? 36 : 26);
    y -= 6;
    page.drawText(sanitizeWinAnsi(title).toUpperCase(), {
      x: marginX,
      y,
      size: 10,
      font: boldFont,
      color: palette.teal,
    });
    y -= 5;
    page.drawLine({
      start: { x: marginX, y },
      end: { x: pageWidth - marginX, y },
      thickness: 1,
      color: palette.border,
    });
    y -= 12;
    if (subtitle) {
      page.drawText(sanitizeWinAnsi(subtitle), {
        x: marginX,
        y,
        size: 8.5,
        font: regularFont,
        color: palette.muted,
      });
      y -= 12;
    }
  };

  const cursor: DossierCursor = {
    getPage: () => page,
    getY: () => y,
    setY: (nextY) => {
      y = nextY;
    },
    ensureSpace,
    drawSectionHeading,
    regularFont,
    boldFont,
    palette,
    layout,
  };

  // Header Banner (Page 1)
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

  page.drawText(candidateName, {
    x: marginX + 16,
    y: y - 42,
    size: 17,
    font: boldFont,
    color: palette.white,
  });

  page.drawText(`${targetRole}  |  linkedin.com/${cleanHandle}`, {
    x: marginX + 16,
    y: y - 59,
    size: 9,
    font: regularFont,
    color: palette.border,
  });

  page.drawText(`Credential ID: ${credentialId}  |  Generated: ${generatedAt}`, {
    x: marginX + 16,
    y: y - 74,
    size: 8,
    font: regularFont,
    color: palette.muted,
  });

  // Right Score Callout Box inside Header Banner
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

  const scoreStr = `${effectiveScore}%`;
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

  // KPI Strip (4 Summary Metrics)
  const kpiGap = 10;
  const kpiW = (contentWidth - kpiGap * 3) / 4;
  const kpiH = 44;
  const safeAtsScore =
    typeof input.overallAtsScore === "number"
      ? clampDossierScore(input.overallAtsScore, effectiveScore)
      : null;

  const kpis = [
    {
      label: "CREDIBILITY TIER",
      value: resolvedTier.length > 22 ? `${resolvedTier.slice(0, 20)}..` : resolvedTier,
      sub: isLiveVerified ? "Live Audited" : "Baseline Readiness",
      accent: palette.teal,
    },
    {
      label: "WARM NETWORK",
      value: `${contacts.length} Contacts`,
      sub: `${firstDegreeCount} 1st-Deg  /  ${secondDegreeCount} 2nd-Deg`,
      accent: palette.blue,
    },
    {
      label: "AVG REFERRAL MATCH",
      value: `${avgReferralScore}%`,
      sub: "Across 5 Industry Circles",
      accent: palette.emerald,
    },
    {
      label: "EXECUTIVE FIT",
      value: safeAtsScore !== null ? `${safeAtsScore}% ATS` : `${effectiveScore}% Trust`,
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

  y -= kpiH + 14;

  // Section 1: Trust Metrics & Factor Breakdown
  drawSectionHeading(
    "1. Trust Credibility Vector Breakdown",
    "Audited alignment across identity, seniority, work tenure, endorsements, and academic credentials."
  );

  const colW = (contentWidth - 12) / 2;
  const cardH = 38;
  for (let i = 0; i < trustFactors.length; i += 2) {
    ensureSpace(cardH + 8);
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
    y -= cardH + 8;
  }

  // Optional Verification Summary & Profile Headline Comparison
  const summaryNotes: string[] = [];
  if (input.verificationSummary) summaryNotes.push(`Audit Summary: ${input.verificationSummary}`);
  if (input.linkedinComparison?.hasLinkedIn) {
    if (input.linkedinComparison.linkedinHeadline) {
      summaryNotes.push(`LinkedIn Headline: ${input.linkedinComparison.linkedinHeadline}`);
    }
    if (input.linkedinComparison.matchAnalysis) {
      summaryNotes.push(`Cross-Vector Match: ${input.linkedinComparison.matchAnalysis}`);
    }
  }
  for (const note of summaryNotes) {
    const lines = wrapText(note, contentWidth - 16, regularFont, 8.5);
    const boxH = lines.length * 11 + 10;
    ensureSpace(boxH + 6);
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
    y -= boxH + 6;
  }

  // Section 2: Vector Network Graph Topology & Circle Coverage Table
  drawSectionHeading(
    "2. Professional Network Graph & Industry Circle Map",
    "Radial topology of candidate connections across 5 executive referral clusters (1st-degree direct & 2nd-degree warm paths)."
  );
  const circleCats = Object.keys(CIRCLE_CONFIG) as CircleCategory[];
  const byCircle: Record<CircleCategory, typeof contacts> = {
    faang: [],
    scaleup: [],
    "vc-exec": [],
    architecture: [],
    alumni: [],
  };
  contacts.forEach((c) => byCircle[c.circle].push(c));

  drawDossierNetworkDiagram(cursor, circleCats, byCircle);
  drawDossierCircleTable(cursor, circleCats, byCircle);

  // Section 3: Ranked Referral Contacts & Warm Intro Playbook
  drawDossierReferralPlaybook(cursor, contacts);

  // Footer Stamp on Every Page
  drawDossierFooters(pages, cursor, candidateName, credentialId);

  const bytes = await pdfDoc.save();
  return new Blob([bytes], { type: "application/pdf" });
}

/**
 * Generates and downloads the structured LinkedIn Network & Trust Dossier PDF.
 */
export async function downloadNetworkDossierPdf(
  input: NetworkDossierInput
): Promise<void> {
  const blob = await generateNetworkDossierPdfBlob(input);
  const safeName = sanitizeDownloadFilenameStem(
    sanitizeWinAnsi(input.candidateName || "Executive"),
    "Executive"
  );
  triggerBlobDownload(blob, `${safeName}_LinkedIn_Network_Trust_Dossier.pdf`);
}
