export { renderTrustGraphicToCanvas } from "./trustBadgeCanvasRenderer";

export type BadgeStyleVariant = "executive" | "compact" | "light";
export type EmbedTabType = "graphic" | "linkedin" | "html" | "markdown" | "credential";
export type ImageExportFormat = "png" | "jpeg";
export type HeaderDimensionPreset = "post-header" | "profile-banner";

export interface TrustBadgeFactorItem {
  name: string;
  score: number;
  weight?: string;
  status?: string;
}

export interface TrustBadgeShareSnippets {
  linkedinPost: string;
  htmlEmbed: string;
  markdownEmbed: string;
  credentialDetails: string;
}

function clampScore(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

function escapeHtmlAttr(value: string): string {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function escapeSvgText(value: string): string {
  return String(value || "").replace(/[\x00-\x1F\x7F<>&"']/g, "");
}

export function cleanLinkedInHandle(linkedinUrl: string): string {
  if (!linkedinUrl.trim()) return "not-linked";
  const cleaned = linkedinUrl
    .trim()
    .replace(/^https?:\/\/(www\.)?linkedin\.com\/(in\/)?/i, "")
    .replace(/\/+$/, "");
  return cleaned.startsWith("in/") ? cleaned : `in/${cleaned}`;
}

export function resolveTrustTier(
  effectiveScore: number,
  credibilityTier?: string
): string {
  if (credibilityTier) return credibilityTier;
  const safe = clampScore(effectiveScore);
  if (safe >= 88) return "Verified High Credibility";
  if (safe >= 75) return "Strong Profile Credibility";
  if (safe >= 62) return "Moderate Credibility";
  return "Baseline Verification";
}

export function computeTrustCredentialId(
  candidateName: string,
  cleanHandle: string,
  effectiveScore: number
): string {
  const safeScore = clampScore(effectiveScore);
  const seed = `${candidateName}-${cleanHandle}-${safeScore}`;
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash << 5) - hash + seed.charCodeAt(i);
    hash |= 0;
  }
  const hex = Math.abs(hash)
    .toString(16)
    .toUpperCase()
    .padStart(6, "0")
    .slice(0, 6);
  return `VT-${safeScore}-${hex}`;
}

export function buildTrustShareSnippets(params: {
  effectiveScore: number;
  resolvedTier: string;
  cleanHandle: string;
  targetRole: string;
  credentialId: string;
  originUrl: string;
  profileDestinationUrl: string;
  badgeSvgUrl: string;
}): TrustBadgeShareSnippets {
  const {
    effectiveScore,
    resolvedTier,
    cleanHandle,
    targetRole,
    credentialId,
    originUrl,
    profileDestinationUrl,
    badgeSvgUrl,
  } = params;
  const safeScore = clampScore(effectiveScore);

  const linkedinPost = `Verified Trust Credential: ${safeScore}% LinkedIn Credibility Score (${resolvedTier})

I completed a cross-vector verification of my public LinkedIn profile (${cleanHandle}) against my executive resume targeting ${targetRole}.

Verification ID: ${credentialId}
• Endorsements & Skill Alignment Verified
• Work History & Tenure Consistency Audited
• Education & Credential Validation Passed
• Public Identity & Seniority Matched

Verify your professional profile credibility: ${originUrl}`;

  const htmlEmbed = `<!-- Verified Trust Credential Badge (${escapeHtmlAttr(credentialId)}) -->
<a href="${escapeHtmlAttr(profileDestinationUrl)}" target="_blank" rel="noopener noreferrer" title="Verified Trust - ${safeScore}% LinkedIn Credibility Score (${escapeHtmlAttr(resolvedTier)})">
  <img src="${escapeHtmlAttr(badgeSvgUrl)}" alt="Verified Trust Badge - ${safeScore}% LinkedIn Credibility Score" style="max-width: 100%; height: auto; border: 0;" />
</a>`;

  const markdownEmbed = `[![Verified Trust - ${safeScore}% LinkedIn Credibility Score](${badgeSvgUrl})](${profileDestinationUrl} "Verified Trust Credential ${credentialId}")`;

  const credentialDetails = `Name: Verified Trust — LinkedIn & Resume Credibility Audit (${safeScore}%)
Issuing Organization: Executive Career Intelligence
Issue Date: ${new Date().toLocaleString("en-US", { month: "long", year: "numeric" })}
Credential ID: ${credentialId}
Credential URL: ${badgeSvgUrl}`;

  return {
    linkedinPost,
    htmlEmbed,
    markdownEmbed,
    credentialDetails,
  };
}

export function buildVerifiedTrustBadgeSvg(params: {
  badgeStyle: BadgeStyleVariant;
  effectiveScore: number;
  credentialId: string;
  resolvedTier: string;
  targetRole: string;
  cleanHandle: string;
}): string {
  const {
    badgeStyle,
    effectiveScore,
    credentialId,
    resolvedTier,
    targetRole,
    cleanHandle,
  } = params;

  const safeScore = clampScore(effectiveScore);
  const accentColor = "#7e22ce";
  const bgFill = badgeStyle === "light" ? "#ffffff" : "#09090b";
  const cardStroke = badgeStyle === "light" ? "#e4e4e7" : "#27272a";
  const titleColor = badgeStyle === "light" ? "#09090b" : "#fafafa";
  const subColor = badgeStyle === "light" ? "#52525b" : "#a1a1aa";
  const safeRole = escapeSvgText(targetRole).slice(0, 46);
  const safeHandle = escapeSvgText(cleanHandle).slice(0, 40);
  const safeTier = escapeSvgText(resolvedTier.toUpperCase()).slice(0, 36);
  const safeCredId = escapeSvgText(credentialId).slice(0, 24);

  if (badgeStyle === "compact") {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="310" height="36" viewBox="0 0 310 36" fill="none">
  <rect width="310" height="36" rx="8" fill="#09090b" stroke="#7e22ce" stroke-opacity="0.6" stroke-width="1.5"/>
  <rect x="1" y="1" width="142" height="34" rx="7" fill="#18181b"/>
  <path d="M18 11L24 13.5V18.5C24 22.1 21.4 25.4 18 26.5C14.6 25.4 12 22.1 12 18.5V13.5L18 11Z" stroke="#a855f7" stroke-width="1.75" fill="#7e22ce" fill-opacity="0.2"/>
  <path d="M15.5 18.5L17.2 20.2L20.8 16.6" stroke="#a855f7" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/>
  <text x="31" y="22" fill="#fafafa" font-family="Outfit, sans-serif" font-size="11" font-weight="800" letter-spacing="0.06em">VERIFIED TRUST</text>
  <text x="155" y="22" fill="#c084fc" font-family="monospace" font-size="12" font-weight="800">${safeScore}% CREDIBILITY</text>
</svg>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="420" height="116" viewBox="0 0 420 116" fill="none">
  <rect width="420" height="116" rx="16" fill="${bgFill}" stroke="${accentColor}" stroke-opacity="0.5" stroke-width="1.5"/>
  <rect x="14" y="14" width="88" height="88" rx="12" fill="${accentColor}" fill-opacity="0.1" stroke="${accentColor}" stroke-opacity="0.3"/>
  <text x="58" y="58" text-anchor="middle" fill="${accentColor}" font-family="monospace" font-size="26" font-weight="800">${safeScore}%</text>
  <text x="58" y="76" text-anchor="middle" fill="${titleColor}" font-family="Outfit, sans-serif" font-size="8.5" font-weight="800" letter-spacing="0.1em">CREDIBILITY</text>
  <text x="58" y="90" text-anchor="middle" fill="${subColor}" font-family="Outfit, sans-serif" font-size="7.5" font-weight="600">${safeCredId}</text>
  <rect x="118" y="18" width="116" height="20" rx="5" fill="${accentColor}" fill-opacity="0.15"/>
  <text x="128" y="31.5" fill="${accentColor}" font-family="Outfit, sans-serif" font-size="9" font-weight="800" letter-spacing="0.08em">VERIFIED TRUST</text>
  <text x="242" y="31.5" fill="${subColor}" font-family="Outfit, sans-serif" font-size="8.5" font-weight="700" letter-spacing="0.05em">${safeTier}</text>
  <text x="118" y="58" fill="${titleColor}" font-family="Outfit, sans-serif" font-size="14" font-weight="800">${safeRole}</text>
  <text x="118" y="77" fill="${subColor}" font-family="monospace" font-size="10.5" font-weight="600">${safeHandle}</text>
  <line x1="118" y1="88" x2="402" y2="88" stroke="${cardStroke}" stroke-width="1"/>
  <text x="118" y="102" fill="${subColor}" font-family="Outfit, sans-serif" font-size="8.5" font-weight="600">Endorsements · Work History · Education · Identity Verified</text>
</svg>`;
}
