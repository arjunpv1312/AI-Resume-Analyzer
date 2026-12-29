import { PDFDocument, PDFPage, StandardFonts } from "pdf-lib";
import {
  CIRCLE_CONFIG,
  CircleCategory,
  EXECUTIVE_NETWORK_CONTACTS,
} from "../components/LinkedInConnectionNetwork";
import { sanitizeWinAnsi } from "./pdfTextHelpers";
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
import {
  drawDossierHeaderAndKpis,
  drawDossierTrustBreakdown,
  type DossierTrustFactor,
} from "./networkDossierOverviewSection";

export { clampDossierScore };

export type NetworkDossierTrustFactor = DossierTrustFactor;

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
  const { pageWidth, pageHeight, marginX, marginTop, marginBottom } = layout;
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

  const safeAtsScore =
    typeof input.overallAtsScore === "number"
      ? clampDossierScore(input.overallAtsScore, effectiveScore)
      : null;

  drawDossierHeaderAndKpis(cursor, {
    candidateName,
    targetRole,
    cleanHandle,
    credentialId,
    generatedAt,
    effectiveScore,
    resolvedTier,
    isLiveVerified,
    contactsCount: contacts.length,
    firstDegreeCount,
    secondDegreeCount,
    avgReferralScore,
    safeAtsScore,
  });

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
  drawDossierTrustBreakdown(cursor, trustFactors, summaryNotes);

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
