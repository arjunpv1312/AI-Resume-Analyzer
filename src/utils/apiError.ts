export interface ParsedApiError {
  status: number;
  code: string;
  message: string;
  userMessage: string;
  requestId?: string;
  retryAfterSeconds?: number;
  isAuthError?: boolean;
  requiresAuth?: boolean;
}

export class ApiRequestError extends Error {
  status: number;
  code: string;
  requestId?: string;
  retryAfterSeconds?: number;
  isAuthError?: boolean;
  requiresAuth?: boolean;

  constructor(parsed: ParsedApiError) {
    super(parsed.userMessage);
    this.name = "ApiRequestError";
    this.status = parsed.status;
    this.code = parsed.code;
    this.requestId = parsed.requestId;
    this.retryAfterSeconds = parsed.retryAfterSeconds;
    this.isAuthError = parsed.isAuthError;
    this.requiresAuth = parsed.requiresAuth;
  }
}

function defaultCodeForStatus(status: number): string {
  switch (status) {
    case 400:
      return "BAD_REQUEST";
    case 401:
      return "UNAUTHORIZED";
    case 403:
      return "FORBIDDEN";
    case 404:
      return "NOT_FOUND";
    case 413:
      return "PAYLOAD_TOO_LARGE";
    case 429:
      return "RATE_LIMITED";
    case 502:
      return "BAD_GATEWAY";
    case 503:
      return "SERVICE_UNAVAILABLE";
    case 504:
      return "UPSTREAM_TIMEOUT";
    default:
      return "INTERNAL_ERROR";
  }
}

function sanitizeShortRequestId(raw?: unknown): string | undefined {
  if (typeof raw !== "string") return undefined;
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9._-]/g, "");
  if (!cleaned) return undefined;
  return cleaned.slice(0, 12);
}

export function formatRecoveryMessage(input: {
  status: number;
  code?: string;
  message: string;
  requestId?: string;
  retryAfterSeconds?: number;
}): string {
  const code = (input.code || defaultCodeForStatus(input.status)).toUpperCase();
  const baseMsg = (input.message || "").trim() || "Request failed. Please retry in a moment.";
  let resolved = baseMsg;

  if (code === "RATE_LIMIT_EXCEEDED" || code === "RATE_LIMITED" || input.status === 429) {
    if (
      typeof input.retryAfterSeconds === "number" &&
      Number.isFinite(input.retryAfterSeconds) &&
      input.retryAfterSeconds > 0
    ) {
      resolved = `Too many requests right now. Please wait ${Math.ceil(input.retryAfterSeconds)}s and retry.`;
    } else if (!/wait|retry|later|shortly/i.test(baseMsg)) {
      resolved = `${baseMsg} Please wait a moment and retry.`;
    }
  } else if (code === "UPSTREAM_TIMEOUT" || code === "EXTRACTION_TIMEOUT" || input.status === 504) {
    if (!/timed?\s*out/i.test(baseMsg)) {
      resolved = "The request timed out before finishing. Please retry in a moment.";
    }
  } else if (code === "OCR_BUSY" || (code === "SERVICE_UNAVAILABLE" && input.status === 503)) {
    if (!/busy|unavailable|retry|shortly/i.test(baseMsg)) {
      resolved = "Processing capacity is temporarily busy. Please wait a few moments and retry.";
    }
  } else if (
    code === "PAYLOAD_TOO_LARGE" ||
    code === "UPLOAD_LIMIT_FILE_SIZE" ||
    input.status === 413
  ) {
    if (!/size|limit|mb|smaller/i.test(baseMsg)) {
      resolved = "The uploaded file or request exceeds the size limit. Please upload a smaller file.";
    }
  } else if (code === "ORIGIN_FORBIDDEN") {
    resolved = "Session origin check failed. Please refresh the page and retry.";
  }

  const shortRef = sanitizeShortRequestId(input.requestId);
  if (shortRef && !resolved.includes(`(Ref: ${shortRef})`)) {
    return `${resolved} (Ref: ${shortRef})`;
  }
  return resolved;
}

export async function parseApiErrorResponse(
  response: Response,
  fallbackMessage = "Request failed. Please try again."
): Promise<ParsedApiError> {
  const headerRequestId =
    typeof response.headers?.get === "function"
      ? response.headers.get("x-request-id")?.trim() || undefined
      : undefined;
  const contentType =
    typeof response.headers?.get === "function"
      ? (response.headers.get("content-type") || "").toLowerCase()
      : "";

  let rawBody: Record<string, any> | null = null;
  if (contentType.includes("application/json")) {
    rawBody = await response.json().catch(() => null);
  } else {
    // Attempt JSON parse gracefully if header was omitted, otherwise discard HTML noise safely
    const rawText = await response.text().catch(() => "");
    try {
      const maybeJson = JSON.parse(rawText);
      if (maybeJson && typeof maybeJson === "object" && !Array.isArray(maybeJson)) {
        rawBody = maybeJson as Record<string, any>;
      }
    } catch {
      rawBody = null;
    }
  }

  const code =
    typeof rawBody?.code === "string" && rawBody.code.trim()
      ? rawBody.code.trim()
      : defaultCodeForStatus(response.status);

  const rawErrorMsg =
    typeof rawBody?.error === "string" && rawBody.error.trim()
      ? rawBody.error.trim()
      : typeof rawBody?.details === "string" && rawBody.details.trim()
        ? rawBody.details.trim()
        : typeof rawBody?.message === "string" && rawBody.message.trim()
          ? rawBody.message.trim()
          : fallbackMessage;

  const requestId =
    typeof rawBody?.requestId === "string" && rawBody.requestId.trim()
      ? rawBody.requestId.trim()
      : headerRequestId;

  const retryAfterHeader =
    typeof response.headers?.get === "function"
      ? Number(response.headers.get("retry-after"))
      : NaN;
  const retryAfterSeconds =
    typeof rawBody?.retryAfterSeconds === "number" && Number.isFinite(rawBody.retryAfterSeconds)
      ? rawBody.retryAfterSeconds
      : Number.isFinite(retryAfterHeader) && retryAfterHeader > 0
        ? retryAfterHeader
        : undefined;

  const userMessage = formatRecoveryMessage({
    status: response.status,
    code,
    message: rawErrorMsg,
    requestId,
    retryAfterSeconds,
  });

  return {
    status: response.status,
    code,
    message: rawErrorMsg,
    userMessage,
    requestId,
    retryAfterSeconds,
    isAuthError: Boolean(rawBody?.isAuthError),
    requiresAuth: Boolean(rawBody?.requiresAuth),
  };
}

export function extractApiErrorMessage(
  err: unknown,
  fallback = "Request failed. Please try again."
): string {
  if (err instanceof ApiRequestError) {
    return err.message;
  }
  if (err instanceof Error && err.message.trim()) {
    return err.message.trim();
  }
  return fallback;
}

export const DEFAULT_CLIENT_API_TIMEOUT_MS = 60_000;

export class ApiTimeoutError extends ApiRequestError {
  timeoutMs: number;
  isTimeoutError = true;

  constructor(timeoutMs: number) {
    const seconds = Math.max(1, Math.round(timeoutMs / 1000));
    const userMessage = `Request timed out after ${seconds}s. Please retry in a moment.`;
    super({
      status: 504,
      code: "CLIENT_TIMEOUT",
      message: userMessage,
      userMessage,
    });
    this.name = "ApiTimeoutError";
    this.timeoutMs = timeoutMs;
  }
}

export function isAbortError(err: unknown): boolean {
  if (err instanceof ApiTimeoutError) return false;
  return Boolean(err && typeof err === "object" && (err as { name?: string }).name === "AbortError");
}

export interface ApiFetchOptions extends RequestInit {
  timeoutMs?: number;
  fetchFn?: typeof fetch;
}

/**
 * Executes a browser fetch request with a bounded deadline timeout while preserving
 * caller-supplied AbortSignal cancellation and mapping timeout aborts to ApiTimeoutError.
 */
export async function apiFetchWithTimeout(
  input: RequestInfo | URL,
  options: ApiFetchOptions = {}
): Promise<Response> {
  const {
    timeoutMs = DEFAULT_CLIENT_API_TIMEOUT_MS,
    fetchFn,
    signal: externalSignal,
    ...requestInit
  } = options;

  const effectiveTimeout =
    typeof timeoutMs === "number" && Number.isFinite(timeoutMs)
      ? Math.max(10, Math.floor(timeoutMs))
      : DEFAULT_CLIENT_API_TIMEOUT_MS;

  if (externalSignal?.aborted) {
    throw externalSignal.reason ?? new DOMException("The operation was aborted.", "AbortError");
  }

  const controller = new AbortController();
  let didTimeout = false;

  const timer = setTimeout(() => {
    didTimeout = true;
    controller.abort(new DOMException("Client request timed out", "TimeoutError"));
  }, effectiveTimeout);

  const onExternalAbort = () => {
    controller.abort(externalSignal?.reason);
  };
  if (externalSignal) {
    externalSignal.addEventListener("abort", onExternalAbort, { once: true });
  }

  const impl = fetchFn ?? fetch;

  try {
    return await impl(input, {
      ...requestInit,
      signal: controller.signal,
    });
  } catch (err: any) {
    if (didTimeout && !externalSignal?.aborted) {
      throw new ApiTimeoutError(effectiveTimeout);
    }
    throw err;
  } finally {
    clearTimeout(timer);
    if (externalSignal) {
      externalSignal.removeEventListener("abort", onExternalAbort);
    }
  }
}

