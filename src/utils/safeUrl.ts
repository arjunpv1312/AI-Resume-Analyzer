/**
 * Validates that an untrusted external URL uses strictly http: or https:
 * and does not contain control characters, preventing javascript:, data:, or vbscript: XSS.
 */
export function toSafeExternalHref(rawUrl: unknown): string | null {
  if (typeof rawUrl !== "string") return null;
  // Strip ASCII control characters and surrounding whitespace
  const cleaned = rawUrl.replace(/[\u0000-\u001F\u007F]/g, "").trim();
  if (!cleaned) return null;

  // Reject protocol-relative or ambiguous backslash tricks
  if (cleaned.startsWith("//") || cleaned.includes("\\")) {
    return null;
  }

  let candidate = cleaned;
  // Normalize bare domain URLs (e.g., "linkedin.com/in/user") to https://
  if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(candidate)) {
    if (!/^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}(\/|$)/.test(candidate)) {
      return null;
    }
    candidate = `https://${candidate}`;
  }

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }
    if (!parsed.hostname) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}
