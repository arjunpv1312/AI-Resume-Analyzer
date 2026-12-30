import {
  buildLinkedInTrustFactorsAndChecks,
  parseLinkedInTrustContext,
  scoreLinkedInTrustVectors,
} from "./linkedinTrustVectors";

// Strict XML/SVG entity escaper
export function escapeXml(raw: unknown): string {
  return String(raw ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// Strict LinkedIn URL & handle parser (prevents arbitrary domain SSRF / open redirect inputs)
export function parseSafeLinkedInUsername(input: string): string | null {
  const cleaned = String(input || "")
    .trim()
    .replace(/^@/, "")
    .split("?")[0]
    .split("#")[0]
    .replace(/\/+$/, "");
  if (!cleaned || cleaned.length > 260) return null;

  // Reject explicit URLs targeting non-LinkedIn hosts
  if (/^https?:\/\//i.test(cleaned)) {
    try {
      const parsed = new URL(cleaned);
      const host = parsed.hostname.toLowerCase();
      if (host !== "linkedin.com" && host !== "www.linkedin.com" && !host.endsWith(".linkedin.com")) {
        return null;
      }
    } catch {
      return null;
    }
  }

  const urlMatch = cleaned.match(/linkedin\.com\/in\/([a-zA-Z0-9\-_%]{2,80})/i);
  if (urlMatch) return urlMatch[1];
  if (/^in\/([a-zA-Z0-9\-_%]{2,80})$/i.test(cleaned)) {
    return cleaned.replace(/^in\//i, "");
  }
  if (/^[a-zA-Z0-9\-_%]{2,80}$/.test(cleaned)) {
    return cleaned;
  }
  return null;
}

export function normalizeTrustWeights(weights: unknown): {
  endorsements: number;
  workHistory: number;
  education: number;
  identityRole: number;
} {
  const w =
    weights && typeof weights === "object" && !Array.isArray(weights)
      ? (weights as Record<string, unknown>)
      : {};
  const clampWeight = (val: unknown, fallback = 25): number => {
    const n = typeof val === "number" ? val : Number.NaN;
    if (!Number.isFinite(n)) return fallback;
    return Math.min(100, Math.max(0, n));
  };
  return {
    endorsements: clampWeight(w.endorsements, 25),
    workHistory: clampWeight(w.workHistory, 25),
    education: clampWeight(w.education, 25),
    identityRole: clampWeight(w.identityRole, 25),
  };
}

export function computeLinkedInTrustEvaluation({
  username,
  rawUrl,
  normalizedUrl,
  hasValidUrl,
  rawProfileText,
  resumeText,
  resumeData,
  weights,
}: {
  username: string;
  rawUrl: string;
  normalizedUrl: string;
  hasValidUrl: boolean;
  rawProfileText: string;
  resumeText: unknown;
  resumeData: unknown;
  weights: unknown;
}) {
  const ctx = parseLinkedInTrustContext({
    username,
    hasValidUrl,
    rawProfileText,
    resumeText,
    resumeData,
  });

  const vectors = scoreLinkedInTrustVectors(ctx, {
    username,
    rawUrl,
    hasValidUrl,
  });

  const {
    endorsements: rawEndorsementsW,
    workHistory: rawWorkHistoryW,
    education: rawEducationW,
    identityRole: rawIdentityRoleW,
  } = normalizeTrustWeights(weights);

  const totalWeightSum =
    rawEndorsementsW + rawWorkHistoryW + rawEducationW + rawIdentityRoleW || 100;

  const normEndorsementsW = Math.round((rawEndorsementsW / totalWeightSum) * 100);
  const normWorkHistoryW = Math.round((rawWorkHistoryW / totalWeightSum) * 100);
  const normEducationW = Math.round((rawEducationW / totalWeightSum) * 100);
  const normIdentityRoleW = Math.max(
    0,
    100 - (normEndorsementsW + normWorkHistoryW + normEducationW)
  );

  const combinedIdentityRoleScore = Math.round(
    (vectors.identityScore + vectors.roleScore) / 2
  );

  const credibilityScore = Math.round(
    (vectors.skillScore * rawEndorsementsW +
      vectors.timelineScore * rawWorkHistoryW +
      vectors.educationScore * rawEducationW +
      combinedIdentityRoleScore * rawIdentityRoleW) /
      totalWeightSum
  );

  const { credibilityTier, trustFactors, auditChecks, verificationSummary } =
    buildLinkedInTrustFactorsAndChecks({
      hasValidUrl,
      username,
      candidateName: ctx.candidateName,
      targetRole: ctx.targetRole,
      credibilityScore,
      vectors,
      normalizedWeights: {
        normEndorsementsW,
        normWorkHistoryW,
        normEducationW,
        normIdentityRoleW,
      },
    });

  return {
    success: true,
    credibilityScore,
    trustScore: credibilityScore,
    credibilityTier,
    normalizedUrl,
    handle: username ? `in/${username}` : "",
    candidateName: ctx.candidateName,
    targetRole: ctx.targetRole,
    matchedSkills: vectors.matchedSkills,
    missingOnLinkedIn: vectors.missingOnLinkedIn,
    synchronizedProfileData: ctx.effectiveProfileText,
    trustFactors,
    auditChecks,
    verificationSummary,
    verifiedAt: new Date().toISOString(),
  };
}

export function buildTrustBadgeSvg({
  rawScore,
  rawStyle,
  rawHandle,
  rawRole,
}: {
  rawScore: unknown;
  rawStyle: unknown;
  rawHandle: unknown;
  rawRole: unknown;
}): string {
  const numericScore = Number(rawScore ?? 88);
  const score = !Number.isFinite(numericScore)
    ? 88
    : Math.min(100, Math.max(0, Math.round(numericScore)));
  const normalizedStyle = String(rawStyle || "executive").toLowerCase();
  const style =
    normalizedStyle === "compact" || normalizedStyle === "light"
      ? normalizedStyle
      : "executive";
  const safeHandle = escapeXml(
    String(rawHandle || "Verified LinkedIn Profile").trim().slice(0, 42)
  );
  const safeRole = escapeXml(
    String(rawRole || "Executive Credibility Audit").trim().slice(0, 48)
  );
  const tier =
    score >= 88
      ? "VERIFIED HIGH CREDIBILITY"
      : score >= 75
        ? "STRONG CREDIBILITY"
        : "MODERATE CREDIBILITY";
  const accentColor = score >= 85 ? "#a855f7" : score >= 70 ? "#7e22ce" : "#e11d48";

  if (style === "compact") {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="310" height="36" viewBox="0 0 310 36" fill="none">
  <rect width="310" height="36" rx="8" fill="#09090b" stroke="${accentColor}" stroke-opacity="0.5" stroke-width="1.5"/>
  <rect x="1" y="1" width="142" height="34" rx="7" fill="#18181b"/>
  <path d="M18 11L24 13.5V18.5C24 22.1 21.4 25.4 18 26.5C14.6 25.4 12 22.1 12 18.5V13.5L18 11Z" stroke="${accentColor}" stroke-width="1.75" fill="${accentColor}" fill-opacity="0.15"/>
  <path d="M15.5 18.5L17.2 20.2L20.8 16.6" stroke="${accentColor}" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/>
  <text x="31" y="22" fill="#f4f4f5" font-family="Plus Jakarta Sans, -apple-system, BlinkMacSystemFont, sans-serif" font-size="11" font-weight="800" letter-spacing="0.06em">VERIFIED TRUST</text>
  <text x="155" y="22" fill="${accentColor}" font-family="JetBrains Mono, monospace" font-size="12" font-weight="800">${score}% CREDIBILITY</text>
</svg>`;
  }

  const bgFill = style === "light" ? "#ffffff" : "#09090b";
  const cardStroke = style === "light" ? "#e4e4e7" : "#27272a";
  const titleColor = style === "light" ? "#09090b" : "#f4f4f5";
  const subColor = style === "light" ? "#52525b" : "#a1a1aa";

  return `<svg xmlns="http://www.w3.org/2000/svg" width="420" height="116" viewBox="0 0 420 116" fill="none">
  <rect width="420" height="116" rx="16" fill="${bgFill}" stroke="${accentColor}" stroke-opacity="0.5" stroke-width="1.5"/>
  <rect x="14" y="14" width="88" height="88" rx="12" fill="${accentColor}" fill-opacity="0.12" stroke="${accentColor}" stroke-opacity="0.35"/>
  <text x="58" y="58" text-anchor="middle" fill="${accentColor}" font-family="JetBrains Mono, monospace" font-size="26" font-weight="800">${score}%</text>
  <text x="58" y="76" text-anchor="middle" fill="${titleColor}" font-family="Plus Jakarta Sans, sans-serif" font-size="8.5" font-weight="800" letter-spacing="0.1em">CREDIBILITY</text>
  <text x="58" y="90" text-anchor="middle" fill="${subColor}" font-family="Plus Jakarta Sans, sans-serif" font-size="7.5" font-weight="600">LINKEDIN AUDIT</text>
  <rect x="118" y="18" width="116" height="20" rx="5" fill="${accentColor}" fill-opacity="0.15"/>
  <text x="128" y="31.5" fill="${accentColor}" font-family="Plus Jakarta Sans, sans-serif" font-size="9" font-weight="800" letter-spacing="0.08em">VERIFIED TRUST</text>
  <text x="242" y="31.5" fill="${subColor}" font-family="Plus Jakarta Sans, sans-serif" font-size="8.5" font-weight="700" letter-spacing="0.05em">${tier}</text>
  <text x="118" y="58" fill="${titleColor}" font-family="Plus Jakarta Sans, sans-serif" font-size="14" font-weight="800">${safeRole}</text>
  <text x="118" y="77" fill="${subColor}" font-family="JetBrains Mono, monospace" font-size="10.5" font-weight="600">${safeHandle}</text>
  <line x1="118" y1="88" x2="402" y2="88" stroke="${cardStroke}" stroke-width="1"/>
  <text x="118" y="102" fill="${subColor}" font-family="Plus Jakarta Sans, sans-serif" font-size="8.5" font-weight="600">Endorsements · Work History · Education · Identity Verified</text>
</svg>`;
}
