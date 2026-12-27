import type {
  BadgeStyleVariant,
  HeaderDimensionPreset,
  TrustBadgeFactorItem,
} from "./trustBadgeRenderer";

function clampBadgeScore(score: number): number {
  if (!Number.isFinite(score)) return 0;
  return Math.max(0, Math.min(100, Math.round(score)));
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

interface PaletteTokens {
  isLight: boolean;
  accentPrimary: string;
  accentSecondary: string;
  textMain: string;
  textMuted: string;
  cardSurface: string;
  cardBorder: string;
}

function drawCanvasBackdrop(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  pad: number,
  palette: PaletteTokens
) {
  const { isLight, accentPrimary } = palette;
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

  drawRoundedRect(ctx, pad, pad, width - pad * 2, height - pad * 2, 20);
  ctx.fillStyle = isLight ? "#ffffff" : "#111116";
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = isLight ? "#d4d4d8" : "#27272a";
  ctx.stroke();

  drawRoundedRect(ctx, pad + 24, pad, width - (pad + 24) * 2, 4, 2);
  ctx.fillStyle = accentPrimary;
  ctx.fill();
}

function drawBannerLayout(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  pad: number,
  palette: PaletteTokens,
  params: {
    safeScore: number;
    credentialId: string;
    targetRole: string;
    candidateName: string;
    cleanHandle: string;
    resolvedTier: string;
    defaultFactors: TrustBadgeFactorItem[];
  }
) {
  const { isLight, accentPrimary, textMain, textMuted, cardSurface, cardBorder } = palette;
  const { safeScore, credentialId, targetRole, candidateName, cleanHandle, resolvedTier, defaultFactors } = params;

  const gaugeX = pad + 135;
  const gaugeY = height / 2;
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
    -Math.PI / 2 + (Math.PI * 2 * safeScore) / 100
  );
  ctx.strokeStyle = accentPrimary;
  ctx.lineWidth = 14;
  ctx.lineCap = "round";
  ctx.stroke();

  ctx.fillStyle = textMain;
  ctx.font = "900 44px Outfit, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(`${safeScore}%`, gaugeX, gaugeY + 8);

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
    const tfScore = clampBadgeScore(tf.score);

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
    ctx.fillText(`${tfScore}%`, fx + 18, fy + 70);

    drawRoundedRect(ctx, fx + 18, fy + 84, factorW - 36, 8, 4);
    ctx.fillStyle = isLight ? "#d4d4d8" : "#27272a";
    ctx.fill();

    drawRoundedRect(
      ctx,
      fx + 18,
      fy + 84,
      Math.max(12, ((factorW - 36) * tfScore) / 100),
      8,
      4
    );
    ctx.fillStyle = accentPrimary;
    ctx.fill();
  });
}

function drawPostHeaderLayout(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  pad: number,
  palette: PaletteTokens,
  params: {
    safeScore: number;
    credentialId: string;
    targetRole: string;
    cleanHandle: string;
    resolvedTier: string;
    defaultFactors: TrustBadgeFactorItem[];
  }
) {
  const { isLight, accentPrimary, accentSecondary, textMain, textMuted, cardSurface, cardBorder } = palette;
  const { safeScore, credentialId, targetRole, cleanHandle, resolvedTier, defaultFactors } = params;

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

  const arcGrad = ctx.createLinearGradient(cx - radius, cy - radius, cx + radius, cy + radius);
  arcGrad.addColorStop(0, accentPrimary);
  arcGrad.addColorStop(1, accentSecondary);

  ctx.beginPath();
  ctx.arc(cx, cy, radius, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * safeScore) / 100);
  ctx.strokeStyle = arcGrad;
  ctx.lineWidth = 18;
  ctx.lineCap = "round";
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.fillStyle = textMain;
  ctx.font = "900 62px Outfit, system-ui, sans-serif";
  ctx.fillText(`${safeScore}%`, cx, cy + 14);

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
    const tfScore = clampBadgeScore(tf.score);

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
    ctx.fillText(`${tfScore}%`, bx + 20, by + 76);

    ctx.textAlign = "right";
    ctx.fillStyle = tfScore >= 80 ? accentPrimary : "#be123c";
    ctx.font = "800 12px Outfit, system-ui, sans-serif";
    ctx.fillText(tfScore >= 80 ? "VERIFIED" : "AUDITED", bx + boxW - 20, by + 74);

    const barW = boxW - 40;
    const barY = by + boxH - 26;
    drawRoundedRect(ctx, bx + 20, barY, barW, 8, 4);
    ctx.fillStyle = isLight ? "#e4e4e7" : "#27272a";
    ctx.fill();

    drawRoundedRect(
      ctx,
      bx + 20,
      barY,
      Math.max(12, (barW * tfScore) / 100),
      8,
      4
    );
    ctx.fillStyle = tfScore >= 80 ? accentPrimary : accentSecondary;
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
  const palette: PaletteTokens = {
    isLight,
    accentPrimary: isLight ? "#4c1d95" : "#a855f7",
    accentSecondary: isLight ? "#7e22ce" : "#c084fc",
    textMain: isLight ? "#09090b" : "#fafafa",
    textMuted: isLight ? "#52525b" : "#a1a1aa",
    cardSurface: isLight ? "#f4f4f5" : "#18181b",
    cardBorder: isLight ? "#e4e4e7" : "#27272a",
  };
  const pad = isBanner ? 24 : 36;
  const safeScore = clampBadgeScore(effectiveScore);

  drawCanvasBackdrop(ctx, width, height, pad, palette);

  if (isBanner) {
    drawBannerLayout(ctx, width, height, pad, palette, {
      safeScore,
      credentialId,
      targetRole,
      candidateName,
      cleanHandle,
      resolvedTier,
      defaultFactors,
    });
    return;
  }

  drawPostHeaderLayout(ctx, width, height, pad, palette, {
    safeScore,
    credentialId,
    targetRole,
    cleanHandle,
    resolvedTier,
    defaultFactors,
  });
}
