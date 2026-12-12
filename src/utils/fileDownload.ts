/**
 * Normalizes a dynamic filename stem so exported files never contain path separators,
 * control characters, or empty stems.
 */
export function sanitizeDownloadFilenameStem(
  rawStem: unknown,
  fallback = "Candidate"
): string {
  const str = typeof rawStem === "string" ? rawStem : "";
  const cleaned = str
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return cleaned || fallback;
}

/**
 * Triggers a clean browser download for any Blob and revokes the object URL
 * after a safe delay so all browsers complete reading the payload.
 */
export function triggerBlobDownload(blob: Blob, filename: string): void {
  const safeFilename =
    String(filename || "download")
      .replace(/[\u0000-\u001f\u007f<>:"/\\|?*]+/g, "_")
      .trim() || "download";

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = safeFilename;
  link.style.display = "none";
  document.body.appendChild(link);
  try {
    link.click();
  } finally {
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
