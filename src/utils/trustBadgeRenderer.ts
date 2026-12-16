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
  if (effectiveScore >= 88) return "Verified High Credibility";
  if (effectiveScore >= 75) return "Strong Profile Credibility";
  if (effectiveScore >= 62) return "Moderate Credibility";
  return "Baseline Verification";
}

export function computeTrustCredentialId(
  candidateName: string,
  cleanHandle: string,
  effectiveScore: number
): string {
  const seed = `${candidateName}-${cleanHandle}-${effectiveScore}`;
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
  return `VT-${effectiveScore}-${hex}`;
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

  const linkedinPost = `Verified Trust Credential: ${effectiveScore}% LinkedIn Credibility Score (${resolvedTier})

I completed a cross-vector verification of my public LinkedIn profile (${cleanHandle}) against my executive resume targeting ${targetRole}.

Verification ID: ${credentialId}
• Endorsements & Skill Alignment Verified
• Work History & Tenure Consistency Audited
• Education & Credential Validation Passed
• Public Identity & Seniority Matched

Verify your professional profile credibility: ${originUrl}`;

  const htmlEmbed = `<!-- Verified Trust Credential Badge (${credentialId}) -->
<a href="${profileDestinationUrl}" target="_blank" rel="noopener noreferrer" title="Verified Trust - ${effectiveScore}% LinkedIn Credibility Score (${resolvedTier})">
  <img src="${badgeSvgUrl}" alt="Verified Trust Badge - ${effectiveScore}% LinkedIn Credibility Score" style="max-width: 100%; height: auto; border: 0;" />
</a>`;

  const markdownEmbed = `[![Verified Trust - ${effectiveScore}% LinkedIn Credibility Score](${badgeSvgUrl})](${profileDestinationUrl} "Verified Trust Credential ${credentialId}")`;

  const credentialDetails = `Name: Verified Trust — LinkedIn & Resume Credibility Audit (${effectiveScore}%)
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

function escapeSvgText(value: string): string {
  return value.replace(/[<>&"']/g, "");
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
  <text x="155" y="22" fill="#c084fc" font-family="monospace" font-size="12" font-weight="800">${effectiveScore}% CREDIBILITY</text>
</svg>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="420" height="116" viewBox="0 0 420 116" fill="none">
  <rect width="420" height="116" rx="16" fill="${bgFill}" stroke="${accentColor}" stroke-opacity="0.5" stroke-width="1.5"/>
  <rect x="14" y="14" width="88" height="88" rx="12" fill="${accentColor}" fill-opacity="0.1" stroke="${accentColor}" stroke-opacity="0.3"/>
  <text x="58" y="58" text-anchor="middle" fill="${accentColor}" font-family="monospace" font-size="26" font-weight="800">${effectiveScore}%</text>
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

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

export function renderTrustGraphicToCanvas(
  canvas: HTMLCanvasElement,
  params: {
    dimensionPreset: HeaderDimensionPreset;
    badgeStyle: BadgeStyleVariant;
    effectiveScore: number;
    credentialId: string;
    targetRole: string;
    candidateName: string;
    cleanHandle: string;
    resolvedTier: string;
    defaultFactors: TrustBadgeFactorItem[];
  }
) {
  const {
    dimensionPreset,
    badgeStyle,
    effectiveScore,
    credentialId,
    targetRole,
    candidateName,
    cleanHandle,
    resolvedTier,
    defaultFactors,
  } = params;

  const isBanner = dimensionPreset === "profile-banner";
  const width = isBanner ? 1584 : 1200;
  const height = isBanner ? 396 : 627;
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const isLight = badgeStyle === "light";
  const accentPrimary = isLight ? "#4c1d95" : "#a855f7";
  const accentSecondary = isLight ? "#7e22ce" : "#c084fc";

  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  if (isLight) {
    bgGrad.addColorStop(0, "#fafafa");
    bgGrad.addColorStop(0.5, "#f4f4f5");
    bgGrad.addColorStop(1, "#ede9fe");
  } else {
    bgGrad.addColorStop(0, "#09090b");
    bgGrad.addColorStop(0.6, "#111116");
    bgGrad.addColorStop(1, "#1e1038");
  }
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = isLight
    ? "rgba(9, 9, 11, 0.04)"
    : "rgba(255, 255, 255, 0.03)";
  ctx.lineWidth = 1;
  const gridStep = 48;
  for (let gx = 0; gx < width; gx += gridStep) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, height);
    ctx.stroke();
  }
  for (let gy = 0; gy < height; gy += gridStep) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(width, gy);
    ctx.stroke();
  }

  const pad = isBanner ? 24 : 36;
  drawRoundedRect(ctx, pad, pad, width - pad * 2, height - pad * 2, 20);
  ctx.fillStyle = isLight ? "#ffffff" : "#111116";
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = isLight ? "#d4d4d8" : "#27272a";
  ctx.stroke();

  drawRoundedRect(ctx, pad + 24, pad, width - (pad + 24) * 2, 4, 2);
  ctx.fillStyle = accentPrimary;
  ctx.fill();

  const textMain = isLight ? "#09090b" : "#fafafa";
  const textMuted = isLight ? "#52525b" : "#a1a1aa";
  const cardSurface = isLight ? "#f4f4f5" : "#18181b";
  const cardBorder = isLight ? "#e4e4e7" : "#27272a";

  if (isBanner) {
    const centerY = height / 2;
    const gaugeX = pad + 135;
    const gaugeY = centerY;
    const gaugeR = 86;

    ctx.beginPath();
    ctx.arc(gaugeX, gaugeY, gaugeR, 0, Math.PI * 2);
    ctx.strokeStyle = isLight ? "#e4e4e7" : "#27272a";
    ctx.lineWidth = 14;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(
      gaugeX,
      gaugeY,
      gaugeR,
      -Math.PI / 2,
      -Math.PI / 2 + (Math.PI * 2 * effectiveScore) / 100
    );
    ctx.strokeStyle = accentPrimary;
    ctx.lineWidth = 14;
    ctx.lineCap = "round";
    ctx.stroke();

    ctx.fillStyle = textMain;
    ctx.font = "900 44px Outfit, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`${effectiveScore}%`, gaugeX, gaugeY + 8);

    ctx.fillStyle = accentPrimary;
    ctx.font = "800 11px Outfit, system-ui, sans-serif";
    ctx.fillText("CREDIBILITY", gaugeX, gaugeY + 32);

    ctx.textAlign = "left";
    const midX = pad + 265;

    drawRoundedRect(ctx, midX, pad + 38, 228, 30, 8);
    ctx.fillStyle = isLight ? "#f3e8ff" : "rgba(124, 58, 237, 0.2)";
    ctx.fill();
    ctx.fillStyle = accentPrimary;
    ctx.font = "800 13px Outfit, system-ui, sans-serif";
    ctx.fillText(`VERIFIED TRUST · ${credentialId}`, midX + 14, pad + 58);

    ctx.fillStyle = textMain;
    ctx.font = "900 32px Outfit, system-ui, sans-serif";
    ctx.fillText(targetRole.slice(0, 44), midX, pad + 114);

    ctx.fillStyle = textMuted;
    ctx.font = "600 17px monospace";
    ctx.fillText(
      `${candidateName}  ·  linkedin.com/${cleanHandle}  ·  ${resolvedTier}`,
      midX,
      pad + 148
    );

    const factorW = 280;
    const factorGap = 16;
    defaultFactors.forEach((tf, idx) => {
      const fx = midX + idx * (factorW + factorGap);
      const fy = pad + 182;
      if (fx + factorW > width - pad - 20) return;

      drawRoundedRect(ctx, fx, fy, factorW, 110, 14);
      ctx.fillStyle = cardSurface;
      ctx.fill();
      ctx.strokeStyle = cardBorder;
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = textMuted;
      ctx.font = "700 13px Outfit, system-ui, sans-serif";
      ctx.fillText(tf.name.slice(0, 26), fx + 18, fy + 34);

      ctx.fillStyle = textMain;
      ctx.font = "900 26px monospace";
      ctx.fillText(`${tf.score}%`, fx + 18, fy + 70);

      drawRoundedRect(ctx, fx + 18, fy + 84, factorW - 36, 8, 4);
      ctx.fillStyle = isLight ? "#d4d4d8" : "#27272a";
      ctx.fill();

      drawRoundedRect(
        ctx,
        fx + 18,
        fy + 84,
        Math.max(12, ((factorW - 36) * tf.score) / 100),
        8,
        4
      );
      ctx.fillStyle = accentPrimary;
      ctx.fill();
    });
    return;
  }

  // Standard Post Header Layout (1200 x 627)
  const innerX = pad + 40;
  const innerY = pad + 38;
  const innerW = width - (pad + 40) * 2;

  drawRoundedRect(ctx, innerX, innerY, 248, 36, 8);
  ctx.fillStyle = isLight ? "#f3e8ff" : "rgba(124, 58, 237, 0.18)";
  ctx.fill();
  ctx.strokeStyle = isLight ? "#c4b5fd" : "rgba(139, 92, 246, 0.45)";
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.fillStyle = accentPrimary;
  ctx.textAlign = "left";
  ctx.font = "800 14px Outfit, system-ui, sans-serif";
  ctx.fillText("VERIFIED TRUST CREDENTIAL", innerX + 16, innerY + 23);

  const dateStr = new Date().toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  ctx.textAlign = "right";
  ctx.fillStyle = textMuted;
  ctx.font = "700 14px monospace";
  ctx.fillText(
    `ID: ${credentialId}   ·   AUDITED: ${dateStr.toUpperCase()}`,
    innerX + innerW,
    innerY + 23
  );

  const leftCardX = innerX;
  const leftCardY = innerY + 58;
  const leftCardW = 340;
  const leftCardH = 385;

  drawRoundedRect(ctx, leftCardX, leftCardY, leftCardW, leftCardH, 16);
  ctx.fillStyle = cardSurface;
  ctx.fill();
  ctx.strokeStyle = cardBorder;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const cx = leftCardX + leftCardW / 2;
  const cy = leftCardY + 158;
  const radius = 102;

  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.strokeStyle = isLight ? "#e4e4e7" : "#27272a";
  ctx.lineWidth = 18;
  ctx.stroke();

  const arcGrad = ctx.createLinearGradient(
    cx - radius,
    cy - radius,
    cx + radius,
    cy + radius
  );
  arcGrad.addColorStop(0, accentPrimary);
  arcGrad.addColorStop(1, accentSecondary);

  ctx.beginPath();
  ctx.arc(
    cx,
    cy,
    radius,
    -Math.PI / 2,
    -Math.PI / 2 + (Math.PI * 2 * effectiveScore) / 100
  );
  ctx.strokeStyle = arcGrad;
  ctx.lineWidth = 18;
  ctx.lineCap = "round";
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.fillStyle = textMain;
  ctx.font = "900 62px Outfit, system-ui, sans-serif";
  ctx.fillText(`${effectiveScore}%`, cx, cy + 14);

  ctx.fillStyle = accentPrimary;
  ctx.font = "800 13px Outfit, system-ui, sans-serif";
  ctx.fillText("CREDIBILITY SCORE", cx, cy + 44);

  drawRoundedRect(ctx, leftCardX + 32, leftCardY + 292, leftCardW - 64, 40, 8);
  ctx.fillStyle = isLight ? "#f3e8ff" : "rgba(124, 58, 237, 0.16)";
  ctx.fill();
  ctx.strokeStyle = isLight ? "#c4b5fd" : "rgba(139, 92, 246, 0.4)";
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = accentPrimary;
  ctx.font = "800 13px Outfit, system-ui, sans-serif";
  ctx.fillText(resolvedTier.toUpperCase(), cx, leftCardY + 317);

  ctx.fillStyle = textMuted;
  ctx.font = "600 13px Outfit, system-ui, sans-serif";
  ctx.fillText("Profile vs. Resume Audit", cx, leftCardY + 358);

  const rightX = leftCardX + leftCardW + 32;
  const rightW = innerW - leftCardW - 32;

  ctx.textAlign = "left";
  ctx.fillStyle = accentPrimary;
  ctx.font = "800 13px Outfit, system-ui, sans-serif";
  ctx.fillText("CANDIDATE IDENTITY & TARGET BENCHMARK", rightX, leftCardY + 24);

  ctx.fillStyle = textMain;
  ctx.font = "900 34px Outfit, system-ui, sans-serif";
  ctx.fillText(targetRole.slice(0, 36), rightX, leftCardY + 66);

  ctx.fillStyle = textMuted;
  ctx.font = "600 17px monospace";
  ctx.fillText(`linkedin.com/${cleanHandle}`, rightX, leftCardY + 98);

  const gridY = leftCardY + 126;
  const colGap = 18;
  const rowGap = 18;
  const boxW = (rightW - colGap) / 2;
  const boxH = (leftCardH - 126 - rowGap) / 2;

  defaultFactors.forEach((tf, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const bx = rightX + col * (boxW + colGap);
    const by = gridY + row * (boxH + rowGap);

    drawRoundedRect(ctx, bx, by, boxW, boxH, 14);
    ctx.fillStyle = cardSurface;
    ctx.fill();
    ctx.strokeStyle = cardBorder;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.fillStyle = textMuted;
    ctx.font = "700 14px Outfit, system-ui, sans-serif";
    ctx.fillText(tf.name.slice(0, 26), bx + 20, by + 36);

    ctx.fillStyle = textMain;
    ctx.font = "900 30px monospace";
    ctx.fillText(`${tf.score}%`, bx + 20, by + 76);

    ctx.textAlign = "right";
    ctx.fillStyle = tf.score >= 80 ? accentPrimary : "#be123c";
    ctx.font = "800 12px Outfit, system-ui, sans-serif";
    ctx.fillText(
      tf.score >= 80 ? "VERIFIED" : "AUDITED",
      bx + boxW - 20,
      by + 74
    );

    const barW = boxW - 40;
    const barY = by + boxH - 26;
    drawRoundedRect(ctx, bx + 20, barY, barW, 8, 4);
    ctx.fillStyle = isLight ? "#e4e4e7" : "#27272a";
    ctx.fill();

    drawRoundedRect(
      ctx,
      bx + 20,
      barY,
      Math.max(12, (barW * tf.score) / 100),
      8,
      4
    );
    ctx.fillStyle = tf.score >= 80 ? accentPrimary : accentSecondary;
    ctx.fill();
  });

  const footerY = height - pad - 24;
  ctx.textAlign = "left";
  ctx.fillStyle = textMuted;
  ctx.font = "600 13px Outfit, system-ui, sans-serif";
  ctx.fillText(
    "Executive Career Intelligence  ·  Cross-Vector LinkedIn & Resume Verification",
    innerX,
    footerY
  );

  ctx.textAlign = "right";
  ctx.fillStyle = accentPrimary;
  ctx.font = "700 13px monospace";
  ctx.fillText("1200×627 LINKEDIN POST HEADER VERIFIED", innerX + innerW, footerY);
}
