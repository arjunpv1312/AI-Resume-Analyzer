export type CardTheme = "obsidian-violet" | "royal-purple" | "clean-white";
export type CardFormat = "post" | "banner";

export interface TrustScoreCardFactor {
  name: string;
  score: number;
  weight?: string;
  status?: string;
}

export interface TrustScoreCardParams {
  theme: CardTheme;
  format: CardFormat;
  customName: string;
  targetRole: string;
  cleanHandle: string;
  effectiveScore: number;
  resolvedTier: string;
  credentialId: string;
  factors: TrustScoreCardFactor[];
}

export function clampTrustCardScore(value: number | null, fallback = 86): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return Math.min(100, Math.max(0, Math.round(value)));
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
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

export function drawTrustScoreCardCanvas(
  canvas: HTMLCanvasElement,
  params: TrustScoreCardParams
): void {
  const {
    theme,
    format,
    customName,
    targetRole,
    cleanHandle,
    effectiveScore,
    resolvedTier,
    credentialId,
    factors,
  } = params;

  const safeScore = clampTrustCardScore(effectiveScore, 0);
  const width = format === "banner" ? 1584 : 1200;
  const height = format === "banner" ? 396 : 628;

  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const isLight = theme === "clean-white";
  const isRoyal = theme === "royal-purple";

  const bg = ctx.createLinearGradient(0, 0, width, height);
  if (isLight) {
    bg.addColorStop(0, "#fafafa");
    bg.addColorStop(0.5, "#f4f4f5");
    bg.addColorStop(1, "#ede9fe");
  } else if (isRoyal) {
    bg.addColorStop(0, "#120726");
    bg.addColorStop(0.5, "#230f47");
    bg.addColorStop(1, "#09090b");
  } else {
    bg.addColorStop(0, "#09090b");
    bg.addColorStop(0.55, "#111116");
    bg.addColorStop(1, "#1e1038");
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = isLight ? "rgba(9, 9, 11, 0.04)" : "rgba(255, 255, 255, 0.03)";
  ctx.lineWidth = 1;
  for (let x = 0; x < width; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = 0; y < height; y += 48) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  const cardPadding = 32;
  const cw = width - cardPadding * 2;
  const ch = height - cardPadding * 2;
  drawRoundedRect(ctx, cardPadding, cardPadding, cw, ch, 24);
  ctx.fillStyle = isLight ? "#ffffff" : "#111116";
  ctx.fill();
  ctx.strokeStyle = isLight ? "#d4d4d8" : "#27272a";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const textPrimary = isLight ? "#09090b" : "#fafafa";
  const textSecondary = isLight ? "#52525b" : "#a1a1aa";
  const accentPrimary = isLight ? "#4c1d95" : "#a855f7";
  const accentSecondary = isLight ? "#7e22ce" : "#c084fc";

  const pillX = cardPadding + 36;
  const pillY = cardPadding + 32;
  drawRoundedRect(ctx, pillX, pillY, 240, 36, 8);
  ctx.fillStyle = isLight ? "#f3e8ff" : "rgba(124, 58, 237, 0.18)";
  ctx.fill();
  ctx.strokeStyle = isLight ? "#c4b5fd" : "rgba(139, 92, 246, 0.45)";
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.font = "bold 13px Outfit, sans-serif";
  ctx.fillStyle = accentPrimary;
  ctx.fillText("VERIFIED TRUST AUDIT", pillX + 16, pillY + 23);

  ctx.font = "bold 13px monospace";
  ctx.fillStyle = textSecondary;
  ctx.textAlign = "right";
  ctx.fillText(`ID: ${credentialId}`, cardPadding + cw - 36, pillY + 23);
  ctx.textAlign = "left";

  if (format === "post") {
    ctx.font = "900 42px Outfit, sans-serif";
    ctx.fillStyle = textPrimary;
    ctx.fillText(customName, cardPadding + 36, cardPadding + 120);

    ctx.font = "600 20px Outfit, sans-serif";
    ctx.fillStyle = textSecondary;
    ctx.fillText(targetRole, cardPadding + 36, cardPadding + 155);

    const handleY = cardPadding + 175;
    drawRoundedRect(ctx, cardPadding + 36, handleY, 240, 32, 8);
    ctx.fillStyle = isLight ? "#f4f4f5" : "#18181b";
    ctx.fill();
    ctx.font = "bold 13px monospace";
    ctx.fillStyle = accentPrimary;
    ctx.fillText(
      `in/${cleanHandle.replace(/^in\//i, "")}`,
      cardPadding + 52,
      handleY + 21
    );

    const circleCenterX = width - cardPadding - 180;
    const circleCenterY = cardPadding + 160;
    const radius = 95;

    ctx.beginPath();
    ctx.arc(circleCenterX, circleCenterY, radius, 0, Math.PI * 2);
    ctx.strokeStyle = isLight ? "#e4e4e7" : "#27272a";
    ctx.lineWidth = 14;
    ctx.stroke();

    ctx.beginPath();
    const startAngle = -Math.PI / 2;
    const endAngle = startAngle + (safeScore / 100) * (Math.PI * 2);
    ctx.arc(circleCenterX, circleCenterY, radius, startAngle, endAngle);
    const arcGrad = ctx.createLinearGradient(
      circleCenterX - radius,
      circleCenterY - radius,
      circleCenterX + radius,
      circleCenterY + radius
    );
    arcGrad.addColorStop(0, accentPrimary);
    arcGrad.addColorStop(1, accentSecondary);
    ctx.strokeStyle = arcGrad;
    ctx.lineWidth = 14;
    ctx.lineCap = "round";
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.font = "900 60px Outfit, sans-serif";
    ctx.fillStyle = textPrimary;
    ctx.fillText(`${safeScore}%`, circleCenterX, circleCenterY + 14);

    ctx.font = "bold 12px Outfit, sans-serif";
    ctx.fillStyle = accentPrimary;
    ctx.fillText("CREDIBILITY SCORE", circleCenterX, circleCenterY + 36);
    ctx.textAlign = "left";

    const tierY = cardPadding + 235;
    drawRoundedRect(ctx, cardPadding + 36, tierY, 320, 36, 8);
    ctx.fillStyle = isLight ? "#f3e8ff" : "rgba(124, 58, 237, 0.16)";
    ctx.fill();
    ctx.strokeStyle = isLight ? "#c4b5fd" : "rgba(139, 92, 246, 0.4)";
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.font = "bold 13px Outfit, sans-serif";
    ctx.fillStyle = accentPrimary;
    ctx.fillText(resolvedTier.toUpperCase(), cardPadding + 52, tierY + 23);

    const factorY = height - cardPadding - 180;
    const factorW = (cw - 72 - 36) / 4;
    const factorH = 120;

    factors.forEach((f, idx) => {
      const fx = cardPadding + 36 + idx * (factorW + 12);
      drawRoundedRect(ctx, fx, factorY, factorW, factorH, 14);
      ctx.fillStyle = isLight ? "#f4f4f5" : "#18181b";
      ctx.fill();
      ctx.strokeStyle = isLight ? "#e4e4e7" : "#27272a";
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.font = "bold 26px Outfit, sans-serif";
      ctx.fillStyle = accentPrimary;
      ctx.fillText(`${clampTrustCardScore(f.score, 0)}%`, fx + 18, factorY + 42);

      ctx.font = "bold 12px Outfit, sans-serif";
      ctx.fillStyle = textPrimary;
      const words = f.name.split(" ");
      if (words.length > 2) {
        ctx.fillText(words.slice(0, 2).join(" "), fx + 18, factorY + 70);
        ctx.fillText(words.slice(2).join(" "), fx + 18, factorY + 90);
      } else {
        ctx.fillText(f.name, fx + 18, factorY + 75);
      }
    });

    const footerY = height - cardPadding - 24;
    ctx.font = "600 12px Outfit, sans-serif";
    ctx.fillStyle = textSecondary;
    ctx.fillText("Executive Resume & LinkedIn Cross-Vector Engine", cardPadding + 36, footerY);

    ctx.textAlign = "right";
    ctx.fillText("Verified with Local Parsing Architecture", cardPadding + cw - 36, footerY);
    ctx.textAlign = "left";
  } else {
    ctx.font = "900 36px Outfit, sans-serif";
    ctx.fillStyle = textPrimary;
    ctx.fillText(customName, cardPadding + 36, cardPadding + 115);

    ctx.font = "600 18px Outfit, sans-serif";
    ctx.fillStyle = textSecondary;
    ctx.fillText(
      `${targetRole}  ·  in/${cleanHandle.replace(/^in\//i, "")}`,
      cardPadding + 36,
      cardPadding + 150
    );

    const rightX = width - cardPadding - 240;
    const rightY = cardPadding + 85;
    drawRoundedRect(ctx, rightX, rightY, 200, 180, 18);
    ctx.fillStyle = isLight ? "#f3e8ff" : "rgba(124, 58, 237, 0.16)";
    ctx.fill();
    ctx.strokeStyle = isLight ? "#c4b5fd" : "rgba(139, 92, 246, 0.45)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.font = "900 64px Outfit, sans-serif";
    ctx.fillStyle = textPrimary;
    ctx.fillText(`${safeScore}%`, rightX + 100, rightY + 90);

    ctx.font = "bold 13px Outfit, sans-serif";
    ctx.fillStyle = accentPrimary;
    ctx.fillText("TRUST SCORE", rightX + 100, rightY + 120);

    ctx.font = "600 11px Outfit, sans-serif";
    ctx.fillStyle = textSecondary;
    ctx.fillText(resolvedTier, rightX + 100, rightY + 145);
    ctx.textAlign = "left";

    const factorStartY = cardPadding + 185;
    factors.slice(0, 3).forEach((f, idx) => {
      const fx = cardPadding + 36 + idx * 260;
      drawRoundedRect(ctx, fx, factorStartY, 240, 80, 14);
      ctx.fillStyle = isLight ? "#f4f4f5" : "#18181b";
      ctx.fill();
      ctx.strokeStyle = isLight ? "#e4e4e7" : "#27272a";
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.font = "bold 24px Outfit, sans-serif";
      ctx.fillStyle = accentPrimary;
      ctx.fillText(`${clampTrustCardScore(f.score, 0)}%`, fx + 16, factorStartY + 42);

      ctx.font = "bold 11px Outfit, sans-serif";
      ctx.fillStyle = textPrimary;
      ctx.fillText(f.name, fx + 16, factorStartY + 64);
    });
  }
}
