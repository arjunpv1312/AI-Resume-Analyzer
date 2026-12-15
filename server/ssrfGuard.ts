import dns from "node:dns/promises";
import net from "node:net";

export interface LookupAddress {
  address: string;
  family: number;
}

export type DnsLookupFn = (hostname: string) => Promise<LookupAddress[]>;

export interface ParsedPublicProfileUrl {
  url: string;
  hostname: string;
  profileType: "github" | "portfolio";
  githubHandle?: string;
}

const BLOCKED_EXACT_HOSTS = new Set([
  "localhost",
  "localtest.me",
  "lvh.me",
  "vcap.me",
  "nip.io",
  "xip.io",
  "sslip.io",
  "traefik.me",
  "metadata",
  "metadata.google.internal",
  "metadata.goog",
  "instance-data",
]);

const BLOCKED_HOST_SUFFIXES = [
  ".localhost",
  ".local",
  ".internal",
  ".localdomain",
  ".home.arpa",
  ".arpa",
  ".lan",
  ".home",
  ".corp",
  ".intranet",
  ".svc",
  ".cluster.local",
  ".localtest.me",
  ".lvh.me",
  ".vcap.me",
  ".nip.io",
  ".xip.io",
  ".sslip.io",
  ".traefik.me",
];

function ipv4ToUint32(ip: string): number | null {
  const parts = ip.split(".");
  if (parts.length !== 4) return null;
  let value = 0;
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) return null;
    const n = Number(part);
    if (!Number.isInteger(n) || n < 0 || n > 255) return null;
    value = (value << 8) | n;
  }
  return value >>> 0;
}

function isPublicIpv4(ip: string): boolean {
  const n = ipv4ToUint32(ip);
  if (n === null) return false;

  const blockedCidrs: Array<[number, number]> = [
    [0x00000000, 0xff000000], // 0.0.0.0/8     Current network
    [0x0a000000, 0xff000000], // 10.0.0.0/8    RFC1918 private
    [0x64400000, 0xffc00000], // 100.64.0.0/10 RFC6598 CGNAT
    [0x7f000000, 0xff000000], // 127.0.0.0/8   Loopback
    [0xa9fe0000, 0xffff0000], // 169.254.0.0/16 Link-local & cloud metadata
    [0xac100000, 0xfff00000], // 172.16.0.0/12 RFC1918 private
    [0xc0000000, 0xffffff00], // 192.0.0.0/24  IETF protocol assignments
    [0xc0000200, 0xffffff00], // 192.0.2.0/24  TEST-NET-1
    [0xc0586300, 0xffffff00], // 192.88.99.0/24 6to4 anycast
    [0xc0a80000, 0xffff0000], // 192.168.0.0/16 RFC1918 private
    [0xc6120000, 0xfffe0000], // 198.18.0.0/15 Benchmark
    [0xc6336400, 0xffffff00], // 198.51.100.0/24 TEST-NET-2
    [0xcb007100, 0xffffff00], // 203.0.113.0/24 TEST-NET-3
    [0xe0000000, 0xf0000000], // 224.0.0.0/4   Multicast
    [0xf0000000, 0xf0000000], // 240.0.0.0/4   Reserved / Broadcast
  ];

  for (const [network, mask] of blockedCidrs) {
    if ((n & mask) >>> 0 === network >>> 0) {
      return false;
    }
  }
  return true;
}

function parseIpv6Groups(ip: string): number[] | null {
  let working = ip.toLowerCase();
  if (working.includes("%")) return null; // Reject zone-indexed local addresses

  // Expand trailing embedded IPv4 (e.g., ::ffff:127.0.0.1 or 64:ff9b::169.254.169.254)
  const lastColon = working.lastIndexOf(":");
  if (lastColon !== -1 && working.slice(lastColon + 1).includes(".")) {
    const v4Part = working.slice(lastColon + 1);
    const v4Int = ipv4ToUint32(v4Part);
    if (v4Int === null) return null;
    const hi = ((v4Int >>> 16) & 0xffff).toString(16);
    const lo = (v4Int & 0xffff).toString(16);
    working = `${working.slice(0, lastColon + 1)}${hi}:${lo}`;
  }

  const halves = working.split("::");
  if (halves.length > 2) return null;

  const left = halves[0] ? halves[0].split(":") : [];
  const right = halves.length === 2 && halves[1] ? halves[1].split(":") : [];

  if (halves.length === 1 && left.length !== 8) return null;
  if (halves.length === 2 && left.length + right.length >= 8) return null;

  const missingCount = halves.length === 2 ? 8 - (left.length + right.length) : 0;
  const fullHex = [...left, ...Array(missingCount).fill("0"), ...right];
  if (fullHex.length !== 8) return null;

  const groups: number[] = [];
  for (const g of fullHex) {
    if (!/^[0-9a-f]{1,4}$/.test(g)) return null;
    groups.push(parseInt(g, 16));
  }
  return groups;
}

function isPublicIpv6(ip: string): boolean {
  const g = parseIpv6Groups(ip);
  if (!g) return false;

  // Must fall strictly within public Global Unicast 2000::/3 (0x2000..0x3fff).
  // Automatically blocks ::/128, ::1/128, ::ffff:0:0/96, 64:ff9b::/96, 100::/64,
  // fc00::/7 (unique local), fe80::/10 (link-local), and ff00::/8 (multicast).
  if (g[0] < 0x2000 || g[0] > 0x3fff) {
    return false;
  }

  // Block 2001:db8::/32 (documentation), 2001::/32 (Teredo tunneling),
  // 2001:2::/48 (benchmarking), and 2001:10::/28..2001:20::/28 (ORCHID)
  if (g[0] === 0x2001) {
    if (g[1] === 0x0db8 || g[1] === 0x0000) return false;
    if (g[1] === 0x0002 && g[2] === 0x0000) return false;
    if ((g[1] & 0xfff0) === 0x0010 || (g[1] & 0xfff0) === 0x0020) return false;
  }

  // Block 2002::/16 (6to4 tunneling, which embeds arbitrary IPv4 in groups[1..2])
  if (g[0] === 0x2002) {
    return false;
  }

  return true;
}

/**
 * Verifies an IPv4 or IPv6 literal is strictly publicly routable.
 */
export function isPublicRoutableIp(rawIp: string): boolean {
  const ip = String(rawIp || "").trim();
  if (!ip) return false;
  const version = net.isIP(ip);
  if (version === 4) return isPublicIpv4(ip);
  if (version === 6) return isPublicIpv6(ip);
  return false;
}

export function isBlockedHostnameSyntax(hostname: string): boolean {
  const host = String(hostname || "").trim().toLowerCase();
  if (!host || host.length > 253) return true;
  if (host.endsWith(".") || host.includes("..") || host.includes("_")) return true;
  if (host.includes("[") || host.includes("]") || host.includes(":")) return true;
  if (!host.includes(".")) return true;

  // Reject IPv4 literals and octal/hex/integer numeric host tricks
  if (/^(\d+|0x[0-9a-f]+)(\.(\d+|0x[0-9a-f]+)){0,3}$/i.test(host)) return true;
  if (net.isIP(host) !== 0) return true;

  if (BLOCKED_EXACT_HOSTS.has(host)) return true;
  for (const suffix of BLOCKED_HOST_SUFFIXES) {
    if (host.endsWith(suffix)) return true;
  }
  return false;
}

/**
 * Strict syntactic SSRF-safe public HTTPS portfolio / GitHub URL parser.
 */
export function parseSafePublicProfileUrl(rawInput: string): ParsedPublicProfileUrl | null {
  let cleaned = String(rawInput || "").trim();
  if (!cleaned || cleaned.length > 300) return null;
  if (/[\x00-\x1F\x7F\\<>\s]/.test(cleaned)) return null;

  if (!/^https?:\/\//i.test(cleaned)) {
    if (/^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}(\/[^\s]*)?$/.test(cleaned)) {
      cleaned = `https://${cleaned}`;
    } else {
      return null;
    }
  }

  try {
    const parsed = new URL(cleaned);
    if (parsed.protocol !== "https:") return null;
    if (parsed.username || parsed.password || parsed.port) return null;

    const host = parsed.hostname.toLowerCase();
    if (isBlockedHostnameSyntax(host)) {
      return null;
    }

    parsed.hash = "";

    const githubMatch =
      host === "github.com" || host === "www.github.com"
        ? parsed.pathname.match(/^\/([a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?)\/?$/)
        : null;

    if (host === "github.com" || host === "www.github.com") {
      const handle = parsed.pathname.split("/").filter(Boolean)[0];
      if (
        handle &&
        /^[a-zA-Z0-9-]{1,39}$/.test(handle) &&
        !["topics", "orgs", "explore", "settings", "features", "enterprise"].includes(
          handle.toLowerCase()
        )
      ) {
        const finalHandle = githubMatch ? githubMatch[1] : handle;
        return {
          url: `https://github.com/${finalHandle}`,
          hostname: "github.com",
          profileType: "github",
          githubHandle: finalHandle,
        };
      }
      return null;
    }

    return {
      url: parsed.toString(),
      hostname: host,
      profileType: "portfolio",
    };
  } catch {
    return null;
  }
}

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

/**
 * Validates grounding URLs returned by external search/AI metadata before surfacing to UI.
 */
export function validateSafeGroundingUri(rawUri: unknown): string | null {
  if (typeof rawUri !== "string") return null;
  const trimmed = rawUri.trim();
  if (!trimmed || trimmed.length > 1000 || /[\x00-\x1F\x7F\s<>]/.test(trimmed)) {
    return null;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
    if (parsed.username || parsed.password) return null;
    if (isBlockedHostnameSyntax(parsed.hostname)) return null;
    return parsed.toString();
  } catch {
    return null;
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

