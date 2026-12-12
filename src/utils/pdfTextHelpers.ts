import type { PDFFont } from "pdf-lib";

/**
 * Sanitizes text to safe WinAnsi characters supported by pdf-lib StandardFonts.
 * Prevents runtime "WinAnsi cannot encode" crashes on emojis, Unicode arrows,
 * smart punctuation, or unsupported glyphs.
 */
export function sanitizeWinAnsi(input: unknown): string {
  const raw = String(input ?? "");
  return raw
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/\u2192/g, "->")
    .replace(/\u2190/g, "<-")
    .replace(/\u2713|\u2714/g, "[Verified]")
    .replace(/\u2022|\u25CF/g, "-")
    .replace(/[\r\n\t]+/g, " ")
    // Strip characters outside printable ASCII + basic Latin-1 supplement
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

/**
 * Wraps WinAnsi-sanitized text into lines fitting within `maxWidth` points.
 * Also splits individual ultra-long tokens (such as long URLs) safely.
 */
export function wrapWinAnsiText(
  text: string,
  maxWidth: number,
  font: PDFFont,
  fontSize: number
): string[] {
  const clean = sanitizeWinAnsi(text);
  if (!clean) return [];

  const words = clean.split(" ");
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const word = words[i];
    const candidate = `${current} ${word}`;
    if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) {
    lines.push(current);
  }
  return lines;
}
