export const MAX_PDF_PAGES = 30;
export const MAX_DOC_PARSE_TIMEOUT_MS = 15_000;
export const MAX_OCR_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_IMAGE_PIXEL_DIM = 12_000;
export const MAX_IMAGE_TOTAL_PIXELS = 60_000_000; // 60 MP max
export const MAX_DOCX_ENTRIES = 500;
export const MAX_DOCX_UNCOMPRESSED_BYTES = 40 * 1024 * 1024; // 40 MB
export const MAX_EXTRACTED_TEXT_CHARS = 250_000;

export const OCR_MAX_CONCURRENT_WORKERS = 2;
export const OCR_MAX_QUEUE_DEPTH = 6;
export const OCR_WORKER_TIMEOUT_MS = 20_000;
export const OCR_QUEUE_WAIT_TIMEOUT_MS = 10_000;

export class OcrBusyError extends Error {
  readonly retryAfterSec: number;
  constructor(
    message = "OCR engine is currently at capacity. Please retry in a few seconds.",
    retryAfterSec = 5
  ) {
    super(message);
    this.name = "OcrBusyError";
    this.retryAfterSec = retryAfterSec;
  }
}

export class OcrTimeoutError extends Error {
  constructor(
    message = "Document OCR processing exceeded the allowed time limit. Please upload a clearer or smaller resume."
  ) {
    super(message);
    this.name = "OcrTimeoutError";
  }
}

export class DocumentResourceLimitError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DocumentResourceLimitError";
  }
}

export class DocumentParseTimeoutError extends Error {
  constructor(message = "Document parsing exceeded the allowed time limit.") {
    super(message);
    this.name = "DocumentParseTimeoutError";
  }
}

export interface OcrWorkerLike {
  recognize: (input: any) => Promise<any>;
  terminate: () => Promise<any>;
}

/**
 * Wraps an async operation in a strict timeout and always cleans up the timer.
 */
export async function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
  createError: () => Error,
  onTimeout?: () => void
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | null = null;
  const timeoutPromise = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => {
      try {
        onTimeout?.();
      } catch {
        // ignore cleanup hook failure
      }
      reject(createError());
    }, timeoutMs);
  });

  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    if (timer !== null) {
      clearTimeout(timer);
    }
  }
}

export interface OcrLimiterOptions {
  maxConcurrent?: number;
  maxQueue?: number;
  workerTimeoutMs?: number;
  queueWaitTimeoutMs?: number;
}

interface QueueWaiter {
  grant: () => void;
  cancel: () => void;
}

/**
 * Bounded semaphore + FIFO queue for heavy Tesseract WASM OCR workers.
 * Prevents CPU/RAM exhaustion DoS from concurrent OCR requests.
 */
export class OcrConcurrencyLimiter {
  readonly maxConcurrent: number;
  readonly maxQueue: number;
  readonly workerTimeoutMs: number;
  readonly queueWaitTimeoutMs: number;

  private activeCount = 0;
  private readonly waitQueue: QueueWaiter[] = [];

  constructor(options: OcrLimiterOptions = {}) {
    this.maxConcurrent = Math.max(1, options.maxConcurrent ?? OCR_MAX_CONCURRENT_WORKERS);
    this.maxQueue = Math.max(0, options.maxQueue ?? OCR_MAX_QUEUE_DEPTH);
    this.workerTimeoutMs = Math.max(50, options.workerTimeoutMs ?? OCR_WORKER_TIMEOUT_MS);
    this.queueWaitTimeoutMs = Math.max(10, options.queueWaitTimeoutMs ?? OCR_QUEUE_WAIT_TIMEOUT_MS);
  }

  getStats() {
    return {
      activeCount: this.activeCount,
      queuedCount: this.waitQueue.length,
    };
  }

  private acquireSlot(): Promise<void> {
    if (this.activeCount < this.maxConcurrent) {
      this.activeCount++;
      return Promise.resolve();
    }

    if (this.waitQueue.length >= this.maxQueue) {
      return Promise.reject(new OcrBusyError());
    }

    return new Promise<void>((resolve, reject) => {
      let settled = false;
      let timer: ReturnType<typeof setTimeout> | null = null;

      const waiter: QueueWaiter = {
        grant: () => {
          if (settled) return;
          settled = true;
          if (timer !== null) clearTimeout(timer);
          this.activeCount++;
          resolve();
        },
        cancel: () => {
          if (settled) return;
          settled = true;
          if (timer !== null) clearTimeout(timer);
          reject(new OcrBusyError());
        },
      };

      timer = setTimeout(() => {
        const idx = this.waitQueue.indexOf(waiter);
        if (idx !== -1) this.waitQueue.splice(idx, 1);
        waiter.cancel();
      }, this.queueWaitTimeoutMs);

      this.waitQueue.push(waiter);
    });
  }

  private releaseSlot(): void {
    this.activeCount = Math.max(0, this.activeCount - 1);
    while (this.waitQueue.length > 0 && this.activeCount < this.maxConcurrent) {
      const next = this.waitQueue.shift();
      if (next) {
        next.grant();
        break;
      }
    }
  }

  /**
   * Acquires a concurrency slot, runs `runWithWorker` within `workerTimeoutMs`,
   * and guarantees slot release and worker termination even on timeout.
   */
  async runOcrWorker<T>(
    createOcrWorker: () => Promise<OcrWorkerLike>,
    execute: (worker: OcrWorkerLike) => Promise<T>
  ): Promise<T> {
    await this.acquireSlot();

    let worker: OcrWorkerLike | null = null;
    let timedOut = false;

    const terminateWorkerSafe = () => {
      if (worker) {
        const target = worker;
        worker = null;
        void Promise.resolve(target.terminate()).catch(() => {});
      }
    };

    const runPromise = (async () => {
      const created = await createOcrWorker();
      if (timedOut) {
        await Promise.resolve(created.terminate()).catch(() => {});
        throw new OcrTimeoutError();
      }
      worker = created;
      return await execute(created);
    })();

    try {
      return await withTimeout(
        runPromise,
        this.workerTimeoutMs,
        () => new OcrTimeoutError(),
        () => {
          timedOut = true;
          terminateWorkerSafe();
        }
      );
    } finally {
      terminateWorkerSafe();
      this.releaseSlot();
    }
  }
}

/**
 * Validates image byte size and header pixel dimensions to block decompression bombs
 * before invoking Tesseract OCR.
 */
export function checkImageResourceLimits(buffer: Buffer): void {
  if (!buffer || buffer.length === 0) {
    throw new DocumentResourceLimitError("Empty image buffer.");
  }
  if (buffer.length > MAX_OCR_IMAGE_BYTES) {
    throw new DocumentResourceLimitError(
      `Image size exceeds maximum OCR limit of ${Math.round(MAX_OCR_IMAGE_BYTES / (1024 * 1024))} MB.`
    );
  }

  // PNG IHDR dimensions (bytes 16..24 when signature + IHDR chunk is present)
  if (
    buffer.length >= 24 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer.subarray(12, 16).toString("ascii") === "IHDR"
  ) {
    const width = buffer.readUInt32BE(16);
    const height = buffer.readUInt32BE(20);
    if (
      width === 0 ||
      height === 0 ||
      width > MAX_IMAGE_PIXEL_DIM ||
      height > MAX_IMAGE_PIXEL_DIM ||
      width * height > MAX_IMAGE_TOTAL_PIXELS
    ) {
      throw new DocumentResourceLimitError(
        `PNG dimensions (${width}x${height}) exceed safe OCR bounds.`
      );
    }
  }

  // BMP BITMAPINFOHEADER dimensions
  if (buffer.length >= 26 && buffer[0] === 0x42 && buffer[1] === 0x4d) {
    const dibSize = buffer.readUInt32LE(14);
    if (dibSize >= 40) {
      const width = Math.abs(buffer.readInt32LE(18));
      const height = Math.abs(buffer.readInt32LE(22));
      if (
        width === 0 ||
        height === 0 ||
        width > MAX_IMAGE_PIXEL_DIM ||
        height > MAX_IMAGE_PIXEL_DIM ||
        width * height > MAX_IMAGE_TOTAL_PIXELS
      ) {
        throw new DocumentResourceLimitError(
          `BMP dimensions (${width}x${height}) exceed safe OCR bounds.`
        );
      }
    }
  }
}

const ZIP_CD_SIG = Buffer.from([0x50, 0x4b, 0x01, 0x02]);

/**
 * Inspects OOXML (.docx) ZIP Central Directory headers to reject zip-bombs
 * (excessive entry counts, Zip64 0xffffffff overflow entries, >40MB expanded payloads,
 * or extreme compression ratios >150x) before passing to mammoth/jszip.
 */
export function checkDocxResourceLimits(buffer: Buffer): void {
  if (!buffer || buffer.length < 30) {
    throw new DocumentResourceLimitError("Invalid DOCX archive.");
  }

  let entries = 0;
  let totalUncompressed = 0;
  let pos = 0;

  while ((pos = buffer.indexOf(ZIP_CD_SIG, pos)) !== -1) {
    if (pos + 46 > buffer.length) break;
    entries++;
    if (entries > MAX_DOCX_ENTRIES) {
      throw new DocumentResourceLimitError(
        `DOCX archive exceeds maximum allowed entry count (${MAX_DOCX_ENTRIES}).`
      );
    }

    const uncompressedSize = buffer.readUInt32LE(pos + 24);
    if (uncompressedSize === 0xffffffff) {
      throw new DocumentResourceLimitError("Unsupported oversized Zip64 entry in DOCX archive.");
    }

    totalUncompressed += uncompressedSize;
    if (totalUncompressed > MAX_DOCX_UNCOMPRESSED_BYTES) {
      throw new DocumentResourceLimitError(
        `DOCX uncompressed content exceeds safety cap of ${Math.round(MAX_DOCX_UNCOMPRESSED_BYTES / (1024 * 1024))} MB.`
      );
    }
    pos += 46;
  }

  const maxRatioAllowed = Math.max(512 * 1024, buffer.length * 150);
  if (totalUncompressed > maxRatioAllowed) {
    throw new DocumentResourceLimitError(
      "DOCX compression ratio exceeds safe decompression bounds."
    );
  }
}

/**
 * Caps extracted resume text to prevent downstream CPU/memory exhaustion.
 */
export function clampExtractedText(raw: string): string {
  if (typeof raw !== "string") return "";
  if (raw.length <= MAX_EXTRACTED_TEXT_CHARS) return raw;
  return raw.slice(0, MAX_EXTRACTED_TEXT_CHARS);
}
