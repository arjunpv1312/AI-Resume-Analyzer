export type ClassifiedGeminiError = Error & {
  statusCode: number;
  code?: string;
  isAuthError?: boolean;
  isQuotaError?: boolean;
  isTimeoutError?: boolean;
  attemptedSources?: string[];
  originalError?: string;
};

// Universal Secret Redaction Helper: Prevents any API keys, credentials, or tokens from ever leaking
export function redactSecrets(
  input: any,
  seen = new WeakSet<object>(),
  depth = 0
): any {
  if (depth > 20) return "[TRUNCATED]";
  if (typeof input === "string") {
    return input
      .replace(/AIza[0-9A-Za-z_\-]{20,}/g, "[REDACTED_API_KEY]")
      .replace(/\b(?:sk|pk)_(?:live|test)_[0-9A-Za-z]{16,}/g, "[REDACTED_KEY]")
      .replace(/\bsk-[0-9A-Za-z_\-]{20,}/g, "[REDACTED_KEY]")
      .replace(/\b(?:ghp|gho|ghu|ghs|ghr)_[0-9A-Za-z]{20,}/g, "[REDACTED_TOKEN]")
      .replace(/\bgithub_pat_[0-9A-Za-z_]{20,}/g, "[REDACTED_TOKEN]")
      .replace(/\bxox[baprs]-[0-9A-Za-z\-]{10,}/g, "[REDACTED_TOKEN]")
      .replace(/key=[a-zA-Z0-9_\-]+/gi, "key=[REDACTED]")
      .replace(/apiKey=[a-zA-Z0-9_\-]+/gi, "apiKey=[REDACTED]")
      .replace(/x-goog-api-key:[^\n\r,]+/gi, "x-goog-api-key: [REDACTED]")
      .replace(/bearer\s+[a-zA-Z0-9_\-\.]+/gi, "bearer [REDACTED]");
  }
  if (input !== null && typeof input === "object") {
    if (seen.has(input)) return "[CIRCULAR]";
    seen.add(input);
    if (Array.isArray(input)) {
      return input.map((item) => redactSecrets(item, seen, depth + 1));
    }
    const copy: Record<string, any> = {};
    for (const [k, v] of Object.entries(input)) {
      if (
        /key|secret|token|credential|password/i.test(k) &&
        typeof v === "string" &&
        v.length > 12
      ) {
        copy[k] = "[REDACTED]";
      } else {
        copy[k] = redactSecrets(v, seen, depth + 1);
      }
    }
    return copy;
  }
  return input;
}

export function isAuthOrKeyError(err: any): boolean {
  if (!err) return false;
  let serialized = "";
  try {
    serialized = typeof err === "string" ? err : JSON.stringify(err);
  } catch {
    serialized = "";
  }
  const msg = (
    typeof err === "string" ? err : (err.message || "") + " " + serialized
  ).toLowerCase();
  return (
    msg.includes("api key not valid") ||
    msg.includes("api_key_invalid") ||
    msg.includes("api key expired") ||
    msg.includes("api key is missing") ||
    msg.includes("api_key_service_blocked") ||
    msg.includes("unauthenticated") ||
    msg.includes("permission_denied") ||
    msg.includes("invalid api key") ||
    (msg.includes("invalid_argument") &&
      (msg.includes("api key") || msg.includes("key"))) ||
    err.status === 401 ||
    err.status === 403 ||
    (err.status === 400 && msg.includes("api key")) ||
    err.code === "API_KEY_INVALID" ||
    err.code === "API_KEY_AUTHENTICATION_FAILED"
  );
}

export function isQuotaOrRateLimitError(err: any): boolean {
  if (!err) return false;
  const msg = String(err?.message || err || "");
  return (
    err?.status === 429 ||
    err?.statusCode === 429 ||
    msg.includes("Quota exceeded") ||
    msg.includes("429") ||
    msg.includes("RESOURCE_EXHAUSTED")
  );
}

export function isTemporaryUpstreamError(err: any): boolean {
  if (!err) return false;
  const errMsg = String(err?.message || err || "");
  return (
    err?.status === 503 ||
    errMsg.includes("503") ||
    errMsg.includes("high demand") ||
    errMsg.includes("UNAVAILABLE") ||
    errMsg.includes("Overloaded") ||
    errMsg.includes("Too Many Requests")
  );
}

export function isTimeoutUpstreamError(err: any): boolean {
  if (!err) return false;
  if (err?.isTimeoutError === true) return true;
  if (err?.status === 504 || err?.statusCode === 504) return true;
  if (
    err?.code === "UPSTREAM_TIMEOUT" ||
    err?.code === "ETIMEDOUT" ||
    err?.code === "UND_ERR_HEADERS_TIMEOUT" ||
    err?.code === "UND_ERR_BODY_TIMEOUT" ||
    err?.name === "TimeoutError" ||
    err?.name === "AbortError"
  ) {
    return true;
  }
  const errMsg = String(err?.message || err || "");
  return /\b(?:timed?\s*out|deadline\s+exceeded|aborted|etimedout)\b/i.test(errMsg);
}

export function classifyGeminiError(
  lastError: any,
  attemptedSources: string[] = []
): ClassifiedGeminiError {
  const isActualAuth = isAuthOrKeyError(lastError);
  const isQuota = isQuotaOrRateLimitError(lastError);
  const isTimeout = isTimeoutUpstreamError(lastError);

  let finalError: ClassifiedGeminiError;
  if (isActualAuth) {
    finalError = Object.assign(
      new Error(
        "AI service authentication is currently unavailable. Please try again shortly."
      ),
      {
        isAuthError: true,
        code: "SERVICE_UNAVAILABLE",
        statusCode: 503,
      }
    );
  } else if (isQuota) {
    finalError = Object.assign(
      new Error(
        "AI service capacity is temporarily busy. Please retry in a few moments."
      ),
      {
        isQuotaError: true,
        code: "RESOURCE_EXHAUSTED",
        statusCode: 429,
      }
    );
  } else if (isTimeout) {
    finalError = Object.assign(
      new Error(
        "AI service timed out while processing your request. Please retry in a moment."
      ),
      {
        isTimeoutError: true,
        code: "UPSTREAM_TIMEOUT",
        statusCode: 504,
      }
    );
  } else {
    finalError = Object.assign(
      new Error(
        redactSecrets(
          lastError?.message || "AI processing interrupted. Please retry in a moment."
        )
      ),
      {
        statusCode: 500,
      }
    );
  }

  finalError.attemptedSources = attemptedSources;
  finalError.originalError = redactSecrets(
    lastError?.message || String(lastError || "")
  );
  return finalError;
}
