export interface PaletteTokens {
  isLight: boolean;
  accentPrimary: string;
  accentSecondary: string;
  textMain: string;
  textMuted: string;
  cardSurface: string;
  cardBorder: string;
}

export function clampBadgeScore(score: number): number {
  if (!Number.isFinite(score)) return 0;
  return Math.max(0, Math.min(100, Math.round(score)));
}

export function drawRoundedRect(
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

export function drawCanvasBackdrop(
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
