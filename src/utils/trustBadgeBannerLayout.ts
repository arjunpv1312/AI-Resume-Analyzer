import type { TrustBadgeFactorItem } from "./trustBadgeRenderer";
import {
  clampBadgeScore,
  drawRoundedRect,
  type PaletteTokens,
} from "./trustBadgeCanvasPrimitives";

export function drawBannerLayout(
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
  const factors = Array.isArray(defaultFactors) ? defaultFactors : [];
  factors.forEach((tf, idx) => {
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
