import path from "path";

export type UploadKind = "pdf" | "docx" | "text" | "image";

export type ImageSubtype = "png" | "jpeg" | "webp" | "bmp" | "tiff";

export const ALLOWED_UPLOAD_EXTS = new Set([
  ".pdf",
  ".docx",
  ".txt",
  ".md",
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
  ".bmp",
  ".tiff",
  ".tif",
]);

export const ALLOWED_UPLOAD_MIMES = new Set([
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "text/plain",
  "text/markdown",
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/bmp",
  "image/tiff",
]);

export interface UploadValidationResult {
  valid: boolean;
  kind?: UploadKind;
  safeFileName: string;
  ext: string;
  reason?: string;
}

const MIME_TO_KIND: Record<string, UploadKind> = {
  "application/pdf": "pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
  "text/plain": "text",
  "text/markdown": "text",
  "image/png": "image",
  "image/jpeg": "image",
  "image/webp": "image",
  "image/bmp": "image",
  "image/tiff": "image",
};

const EXT_TO_KIND: Record<string, UploadKind> = {
  ".pdf": "pdf",
  ".docx": "docx",
  ".txt": "text",
  ".md": "text",
  ".png": "image",
  ".jpg": "image",
  ".jpeg": "image",
  ".webp": "image",
  ".bmp": "image",
  ".tiff": "image",
  ".tif": "image",
};

const EXT_TO_ALLOWED_MIMES: Record<string, ReadonlySet<string>> = {
  ".pdf": new Set(["application/pdf"]),
  ".docx": new Set([
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/zip",
  ]),
  ".txt": new Set(["text/plain", "text/markdown"]),
  ".md": new Set(["text/markdown", "text/plain"]),
  ".png": new Set(["image/png"]),
  ".jpg": new Set(["image/jpeg"]),
  ".jpeg": new Set(["image/jpeg"]),
  ".webp": new Set(["image/webp"]),
  ".bmp": new Set(["image/bmp"]),
  ".tiff": new Set(["image/tiff"]),
  ".tif": new Set(["image/tiff"]),
};

/**
 * Strips directory traversal segments, null bytes, control chars, and unsafe HTML characters
 * from an uploaded filename while preserving its extension within a 140-char cap.
 */
export function sanitizeUploadedFilename(rawName: unknown): string {
  const str = typeof rawName === "string" ? rawName : "";
  // Handle both POSIX and Windows path separators before basename extraction
  const baseSegment = str.replace(/\u0000/g, "").split(/[\\/]/).pop() || "";
  const cleaned = baseSegment
    .replace(/[\u0000-\u001f\u007f-\u009f]/g, "")
    .replace(/[<>:"/\\|?*';`]/g, "_")
    .replace(/\s+/g, " ")
    .replace(/^\.+/, "")
    .trim();

  if (!cleaned) return "uploaded_resume";
  if (cleaned.length <= 140) return cleaned;

  const ext = path.extname(cleaned);
  if (ext && ext.length < 16) {
    const stemLimit = 140 - ext.length;
    return `${cleaned.slice(0, stemLimit)}${ext}`;
  }
  return cleaned.slice(0, 140);
}

/**
 * Normalizes MIME strings (stripping parameters like "; charset=utf-8").
 */
export function normalizeMimeType(mimetype: unknown): string {
  if (typeof mimetype !== "string") return "";
  return mimetype.toLowerCase().split(";")[0].trim();
}

/**
 * Resolves a canonical upload kind ("pdf" | "docx" | "text" | "image") strictly from
 * a consistent (extension, MIME) pair. Serves as the single source of truth for
 * both Multer fileFilter and downstream parser dispatch.
 */
export function resolveUploadKind(
  mimetype: unknown,
  originalname: unknown
): UploadKind | null {
  const safeName = sanitizeUploadedFilename(originalname);
  const ext = path.extname(safeName).toLowerCase();
  const mime = normalizeMimeType(mimetype);

  // Extensionless upload: only accept an explicit non-generic MIME in our allowlist
  if (!ext) {
    if (!ALLOWED_UPLOAD_MIMES.has(mime)) return null;
    return MIME_TO_KIND[mime] ?? null;
  }

  if (!ALLOWED_UPLOAD_EXTS.has(ext)) return null;

  // Generic browser fallback MIME ("application/octet-stream" or "") is permitted
  // ONLY when paired with a valid allowlisted extension, and dispatches by extension
  // (later verified strictly by magic-byte inspection).
  if (mime === "" || mime === "application/octet-stream") {
    return EXT_TO_KIND[ext] ?? null;
  }

  const allowedMimes = EXT_TO_ALLOWED_MIMES[ext];
  if (!allowedMimes || !allowedMimes.has(mime)) {
    return null;
  }

  return EXT_TO_KIND[ext] ?? null;
}

function resolveImageSubtype(ext: string, mime: string): ImageSubtype | null {
  if (ext === ".png" || (!ext && mime === "image/png")) return "png";
  if (ext === ".jpg" || ext === ".jpeg" || (!ext && mime === "image/jpeg")) return "jpeg";
  if (ext === ".webp" || (!ext && mime === "image/webp")) return "webp";
  if (ext === ".bmp" || (!ext && mime === "image/bmp")) return "bmp";
  if (ext === ".tiff" || ext === ".tif" || (!ext && mime === "image/tiff")) return "tiff";
  return null;
}

function hasExecutableOrContainerMagic(buf: Buffer): boolean {
  if (buf.length < 2) return false;
  // PE/DOS MZ
  if (buf[0] === 0x4d && buf[1] === 0x5a) return true;
  if (buf.length >= 4) {
    // ELF (\x7fELF)
    if (buf[0] === 0x7f && buf[1] === 0x45 && buf[2] === 0x4c && buf[3] === 0x46) {
      return true;
    }
    // Mach-O / Universal Binary
    const u32 = buf.readUInt32BE(0);
    if (
      u32 === 0xfeedface ||
      u32 === 0xfeedfacf ||
      u32 === 0xcefaedfe ||
      u32 === 0xcffaedfe ||
      u32 === 0xcafebabe
    ) {
      return true;
    }
    // ZIP container (PK\x03\x04 or empty PK\x05\x06) disguised as text
    if (buf[0] === 0x50 && buf[1] === 0x4b && (buf[2] === 0x03 || buf[2] === 0x05)) {
      return true;
    }
  }
  if (buf.length >= 5 && buf.subarray(0, 5).toString("ascii") === "%PDF-") {
    return true;
  }
  return false;
}

function validatePdfBuffer(buf: Buffer): string | null {
  if (buf.length < 8) return "pdf_too_short";
  const headerPrefix = buf.subarray(0, 10).toString("ascii");
  if (!/^%PDF-[12]\.\d/.test(headerPrefix)) {
    return "invalid_pdf_header";
  }
  // Reject HTML/script polyglot markers embedded near document start
  const probe = buf.subarray(0, Math.min(buf.length, 4096)).toString("latin1").toLowerCase();
  if (/<!doctype\s+html|<html\b|<script\b/.test(probe)) {
    return "pdf_html_polyglot_detected";
  }
  return null;
}

function validateDocxBuffer(buf: Buffer): string | null {
  // Minimum ZIP local file header + central directory requires > 30 bytes
  if (buf.length < 30) return "docx_too_short";
  // Must be a standard ZIP local file header PK\x03\x04 (rejects empty PK\x05\x06 zips)
  if (!(buf[0] === 0x50 && buf[1] === 0x4b && buf[2] === 0x03 && buf[3] === 0x04)) {
    return "invalid_zip_magic";
  }
  // OOXML .docx container must declare WordprocessingML package entries
  // (ZIP entry filenames are stored uncompressed in local/central directory headers)
  const hasContentTypes = buf.includes("[Content_Types].xml");
  const hasWordDir = buf.includes("word/");
  if (!hasContentTypes || !hasWordDir) {
    return "invalid_docx_container";
  }
  return null;
}

function validateImageBuffer(buf: Buffer, subtype: ImageSubtype | null): string | null {
  if (!subtype) return "unsupported_image_subtype";

  switch (subtype) {
    case "png": {
      const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
      if (buf.length < sig.length) return "png_too_short";
      for (let i = 0; i < sig.length; i++) {
        if (buf[i] !== sig[i]) return "invalid_png_signature";
      }
      return null;
    }
    case "jpeg": {
      if (buf.length < 4) return "jpeg_too_short";
      if (buf[0] !== 0xff || buf[1] !== 0xd8 || buf[2] !== 0xff || buf[3] < 0xc0) {
        return "invalid_jpeg_signature";
      }
      return null;
    }
    case "webp": {
      if (buf.length < 12) return "webp_too_short";
      if (
        buf.subarray(0, 4).toString("ascii") !== "RIFF" ||
        buf.subarray(8, 12).toString("ascii") !== "WEBP"
      ) {
        return "invalid_webp_signature";
      }
      return null;
    }
    case "bmp": {
      if (buf.length < 14) return "bmp_too_short";
      if (buf[0] !== 0x42 || buf[1] !== 0x4d) return "invalid_bmp_signature";
      return null;
    }
    case "tiff": {
      if (buf.length < 8) return "tiff_too_short";
      const littleEndian =
        buf[0] === 0x49 && buf[1] === 0x49 && buf[2] === 0x2a && buf[3] === 0x00;
      const bigEndian =
        buf[0] === 0x4d && buf[1] === 0x4d && buf[2] === 0x00 && buf[3] === 0x2a;
      if (!littleEndian && !bigEndian) return "invalid_tiff_signature";
      return null;
    }
  }
}

function validateTextBuffer(buf: Buffer): string | null {
  if (hasExecutableOrContainerMagic(buf)) {
    return "executable_or_archive_disguised_as_text";
  }
  if (buf.includes(0x00)) {
    return "null_bytes_in_text";
  }

  // Reject binary payloads carrying ASCII control bytes (outside \t, \n, \r)
  let controlCount = 0;
  for (let i = 0; i < buf.length; i++) {
    const b = buf[i];
    if ((b >= 0x01 && b <= 0x08) || b === 0x0b || b === 0x0c || (b >= 0x0e && b <= 0x1f)) {
      controlCount++;
      if (controlCount > 2) {
        return "binary_control_bytes_in_text";
      }
    }
  }

  const decoded = buf.toString("utf8");
  // Reject invalid UTF-8 binary blobs containing bursts of replacement chars
  const replacementMatches = decoded.match(/\ufffd/g);
  if (replacementMatches && replacementMatches.length > 4) {
    return "invalid_utf8_binary_blob";
  }

  const trimmedStart = decoded.trimStart();
  if (trimmedStart.startsWith("#!/")) {
    return "shebang_script_disguised_as_text";
  }

  // Scan the entire decoded text (not just first 1KB) so padded whitespace/comment
  // polyglots cannot evade detection.
  if (
    /(?:<!doctype\s+html|<html\b|<head\b|<body\b|<script\b|<iframe\b|<\?php\b|<svg\b[^>\n]{0,200}(?:xmlns=|onload=|onerror=|viewbox=))/i.test(
      decoded
    )
  ) {
    return "html_svg_script_polyglot";
  }

  return null;
}

/**
 * Validates uploaded file buffer, extension, MIME consistency, filename hygiene,
 * magic-byte signatures, OOXML structure (for DOCX), and active polyglot patterns.
 */
export function validateUploadedFileBuffer(
  buffer: Buffer,
  mimetype: string,
  originalname: string
): UploadValidationResult {
  const safeFileName = sanitizeUploadedFilename(originalname);
  const ext = path.extname(safeFileName).toLowerCase();
  const mime = normalizeMimeType(mimetype);

  if (!buffer || buffer.length === 0) {
    return { valid: false, safeFileName, ext, reason: "empty_file" };
  }

  const kind = resolveUploadKind(mime, safeFileName);
  if (!kind) {
    return { valid: false, safeFileName, ext, reason: "unsupported_or_mismatched_type" };
  }

  let errReason: string | null = null;
  if (kind === "pdf") {
    errReason = validatePdfBuffer(buffer);
  } else if (kind === "docx") {
    errReason = validateDocxBuffer(buffer);
  } else if (kind === "image") {
    errReason = validateImageBuffer(buffer, resolveImageSubtype(ext, mime));
  } else if (kind === "text") {
    errReason = validateTextBuffer(buffer);
  }

  if (errReason) {
    return { valid: false, kind, safeFileName, ext, reason: errReason };
  }

  return {
    valid: true,
    kind,
    safeFileName,
    ext,
  };
}
