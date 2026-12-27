import dns from "node:dns/promises";
import {
  isPublicRoutableIp,
  isBlockedHostnameSyntax,
  parseSafePublicProfileUrl,
  validateSafeGroundingUri,
  type ParsedPublicProfileUrl,
} from "./ssrfUrlAndIpChecks";

export {
  isPublicRoutableIp,
  isBlockedHostnameSyntax,
  parseSafePublicProfileUrl,
  validateSafeGroundingUri,
};
export type { ParsedPublicProfileUrl };

export interface LookupAddress {
  address: string;
  family: number;
}

export type DnsLookupFn = (hostname: string) => Promise<LookupAddress[]>;

const defaultDnsLookup: DnsLookupFn = async (hostname: string) => {
  const results = await dns.lookup(hostname, { all: true, verbatim: true });
  return results.map((r) => ({ address: r.address, family: r.family }));
};

export type DnsVerificationResult =
  | { ok: true; parsed: ParsedPublicProfileUrl; resolvedIps: string[] }
  | {
      ok: false;
      reason: "invalid_url" | "ssrf_blocked_dns" | "dns_lookup_failed";
      parsed?: ParsedPublicProfileUrl;
      summary: string;
    };

/**
 * Validates syntax AND performs DNS resolution checks against all returned A/AAAA records
 * to prevent DNS-rebinding or CNAME chains to private/loopback/metadata IPs before outbound fetch.
 */
export async function verifyPublicUrlWithDns(
  rawInput: string,
  lookupFn: DnsLookupFn = defaultDnsLookup,
  timeoutMs: number = 3000
): Promise<DnsVerificationResult> {
  const parsed = parseSafePublicProfileUrl(rawInput);
  if (!parsed) {
    return {
      ok: false,
      reason: "invalid_url",
      summary:
        "Optional URL did not pass public HTTPS safety validation; excluded from score without penalty.",
    };
  }

  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const records = await Promise.race<LookupAddress[]>([
      lookupFn(parsed.hostname),
      new Promise<LookupAddress[]>((_, reject) => {
        timer = setTimeout(() => reject(new Error("DNS_TIMEOUT")), timeoutMs);
      }),
    ]);

    if (!Array.isArray(records) || records.length === 0) {
      return {
        ok: false,
        reason: "dns_lookup_failed",
        parsed,
        summary: `Public host (${parsed.hostname}) did not resolve to any address; excluded without penalty.`,
      };
    }

    const resolvedIps: string[] = [];
    for (const rec of records) {
      if (!rec?.address || !isPublicRoutableIp(rec.address)) {
        return {
          ok: false,
          reason: "ssrf_blocked_dns",
          parsed,
          summary:
            "Host resolved to a non-public or restricted network address and was blocked by SSRF protections.",
        };
      }
      resolvedIps.push(rec.address);
    }

    return { ok: true, parsed, resolvedIps };
  } catch {
    return {
      ok: false,
      reason: "dns_lookup_failed",
      parsed,
      summary: `Public host (${parsed.hostname}) could not be resolved live; excluded without penalty.`,
    };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export const DEFAULT_EXTERNAL_FETCH_TIMEOUT_MS = 5_000;
export const DEFAULT_MAX_EXTERNAL_RESPONSE_BYTES = 512 * 1024; // 512 KB

export type ExternalFetchBlockReason =
  | "invalid_url"
  | "ssrf_blocked_dns"
  | "dns_lookup_failed"
  | "disallowed_host"
  | "redirect_blocked";

export class ExternalFetchBlockedError extends Error {
  readonly code = "EXTERNAL_FETCH_BLOCKED";
  readonly statusCode = 400;
  readonly reason: ExternalFetchBlockReason;

  constructor(message: string, reason: ExternalFetchBlockReason) {
    super(message);
    this.name = "ExternalFetchBlockedError";
    this.reason = reason;
  }
}

export class ExternalFetchSizeError extends Error {
  readonly code = "RESPONSE_TOO_LARGE";
  readonly statusCode = 502;
  readonly maxBytes: number;
  readonly receivedBytes?: number;

  constructor(maxBytes: number, receivedBytes?: number) {
    super(`External response exceeded maximum permitted size (${maxBytes} bytes).`);
    this.name = "ExternalFetchSizeError";
    this.maxBytes = maxBytes;
    this.receivedBytes = receivedBytes;
  }
}

export class ExternalFetchTimeoutError extends Error {
  readonly code = "UPSTREAM_TIMEOUT";
  readonly statusCode = 504;
  readonly isTimeoutError = true;
  readonly timeoutMs: number;

  constructor(timeoutMs: number) {
    super(`External request timed out after ${timeoutMs}ms.`);
    this.name = "ExternalFetchTimeoutError";
    this.timeoutMs = timeoutMs;
  }
}

export interface SafeExternalFetchOptions {
  method?: "GET" | "HEAD";
  headers?: Record<string, string>;
  timeoutMs?: number;
  allowedHosts?: string[];
  lookupFn?: DnsLookupFn;
  fetchFn?: typeof fetch;
  signal?: AbortSignal;
}

export interface SafeExternalFetchResult {
  response: Response;
  url: string;
  resolvedIps: string[];
}

/**
 * Reads a Fetch Response body as UTF-8 text while strictly enforcing a hard byte cap
 * across both Content-Length pre-check and streamed chunk accumulation.
 */
export async function readBoundedResponseText(
  res: Response,
  maxBytes: number = DEFAULT_MAX_EXTERNAL_RESPONSE_BYTES
): Promise<string> {
  const limit = Number.isFinite(maxBytes) && maxBytes > 0
    ? Math.floor(maxBytes)
    : DEFAULT_MAX_EXTERNAL_RESPONSE_BYTES;

  const contentLengthRaw = res.headers?.get?.("content-length");
  if (contentLengthRaw !== null && contentLengthRaw !== undefined && contentLengthRaw !== "") {
    const declaredLength = Number(contentLengthRaw);
    if (Number.isFinite(declaredLength) && declaredLength > limit) {
      await res.body?.cancel?.().catch(() => {});
      throw new ExternalFetchSizeError(limit, declaredLength);
    }
  }

  if (!res.body || typeof res.body.getReader !== "function") {
    const buf = await res.arrayBuffer();
    if (buf.byteLength > limit) {
      throw new ExternalFetchSizeError(limit, buf.byteLength);
    }
    return new TextDecoder("utf-8").decode(buf);
  }

  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value || value.byteLength === 0) continue;

      totalBytes += value.byteLength;
      if (totalBytes > limit) {
        await reader.cancel().catch(() => {});
        throw new ExternalFetchSizeError(limit, totalBytes);
      }
      chunks.push(value);
    }
  } finally {
    try {
      reader.releaseLock();
    } catch {
      // Ignore if stream already closed/cancelled
    }
  }

  const merged = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder("utf-8").decode(merged);
}

/**
 * Reads and parses JSON from an external Fetch Response under a strict byte ceiling.
 */
export async function readBoundedResponseJson<T = unknown>(
  res: Response,
  maxBytes: number = DEFAULT_MAX_EXTERNAL_RESPONSE_BYTES
): Promise<T> {
  const text = await readBoundedResponseText(res, maxBytes);
  return JSON.parse(text) as T;
}

/**
 * Performs an SSRF-validated, DNS-checked, redirect-blocked, timeout-bounded outbound fetch.
 */
export async function safeExternalFetch(
  rawUrl: string,
  options: SafeExternalFetchOptions = {}
): Promise<SafeExternalFetchResult> {
  const timeoutMs =
    typeof options.timeoutMs === "number" && Number.isFinite(options.timeoutMs)
      ? Math.max(10, Math.min(30_000, Math.floor(options.timeoutMs)))
      : DEFAULT_EXTERNAL_FETCH_TIMEOUT_MS;

  const dnsCheck = await verifyPublicUrlWithDns(
    rawUrl,
    options.lookupFn ?? defaultDnsLookup,
    Math.min(timeoutMs, 3_000)
  );
  if ("reason" in dnsCheck) {
    throw new ExternalFetchBlockedError(dnsCheck.summary, dnsCheck.reason);
  }

  if (Array.isArray(options.allowedHosts) && options.allowedHosts.length > 0) {
    const allowed = new Set(options.allowedHosts.map((h) => h.trim().toLowerCase()));
    if (!allowed.has(dnsCheck.parsed.hostname.toLowerCase())) {
      throw new ExternalFetchBlockedError(
        `External host (${dnsCheck.parsed.hostname}) is not in the permitted allowlist.`,
        "disallowed_host"
      );
    }
  }

  const method = options.method === "HEAD" ? "HEAD" : "GET";
  const fetchImpl = options.fetchFn ?? fetch;
  const controller = new AbortController();
  let timedOut = false;

  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort(new DOMException("External fetch timed out", "TimeoutError"));
  }, timeoutMs);

  const externalSignal = options.signal;
  const onExternalAbort = () => {
    controller.abort(externalSignal?.reason);
  };
  if (externalSignal) {
    if (externalSignal.aborted) {
      clearTimeout(timer);
      controller.abort(externalSignal.reason);
    } else {
      externalSignal.addEventListener("abort", onExternalAbort, { once: true });
    }
  }

  try {
    const response = await fetchImpl(dnsCheck.parsed.url, {
      method,
      headers: options.headers,
      redirect: "error",
      signal: controller.signal,
    });
    return {
      response,
      url: dnsCheck.parsed.url,
      resolvedIps: dnsCheck.resolvedIps,
    };
  } catch (err: any) {
    if (timedOut || err?.name === "TimeoutError" || (err?.name === "AbortError" && !externalSignal?.aborted)) {
      throw new ExternalFetchTimeoutError(timeoutMs);
    }
    const causeMsg = String(err?.cause?.message || err?.message || "");
    if (/redirect/i.test(causeMsg)) {
      throw new ExternalFetchBlockedError(
        "Outbound HTTP redirect was blocked by SSRF protections.",
        "redirect_blocked"
      );
    }
    throw err;
  } finally {
    clearTimeout(timer);
    if (externalSignal) {
      externalSignal.removeEventListener("abort", onExternalAbort);
    }
  }
}
