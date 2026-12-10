import type { IncomingHttpHeaders } from "node:http";
import type { NextFunction, Request, Response } from "express";
import type { HelmetOptions } from "helmet";

/**
 * Helmet configuration enforcing strict CSP, frame-ancestors, nosniff, and referrer policy
 * while remaining compatible with AI Studio iframe previews, pdfjs workers, and local HTTP testing.
 */
export function buildHelmetConfig(isProduction: boolean): HelmetOptions {
  return {
    contentSecurityPolicy: {
      useDefaults: false,
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: isProduction ? ["'self'"] : ["'self'", "'unsafe-inline'"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        fontSrc: ["'self'", "https://fonts.gstatic.com", "data:"],
        imgSrc: ["'self'", "data:", "blob:", "https:"],
        connectSrc: isProduction
          ? ["'self'", "blob:", "data:"]
          : ["'self'", "blob:", "data:", "ws:", "wss:"],
        workerSrc: ["'self'", "blob:"],
        frameSrc: ["'self'", "blob:"],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'"],
        frameAncestors: [
          "'self'",
          "https://aistudio.google.com",
          "https://*.google.com",
          "https://*.googleusercontent.com",
          "https://*.run.app",
          "http://localhost:*",
          "http://127.0.0.1:*",
        ],
      },
    },
    referrerPolicy: { policy: "strict-origin-when-cross-origin" },
    dnsPrefetchControl: { allow: false },
    xContentTypeOptions: true,
    crossOriginEmbedderPolicy: false,
    crossOriginOpenerPolicy: false,
    crossOriginResourcePolicy: false,
    frameguard: false,
  };
}

function normalizeHostToken(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const first = raw.split(",")[0]?.trim().toLowerCase();
  if (!first || /[\s\\/@]/.test(first)) return null;
  return first;
}

function expandLoopbackHostAliases(hosts: Set<string>): void {
  for (const h of Array.from(hosts)) {
    if (h.startsWith("127.0.0.1:")) {
      hosts.add(`localhost:${h.slice("127.0.0.1:".length)}`);
    } else if (h.startsWith("localhost:")) {
      hosts.add(`127.0.0.1:${h.slice("localhost:".length)}`);
    } else if (h === "127.0.0.1") {
      hosts.add("localhost");
    } else if (h === "localhost") {
      hosts.add("127.0.0.1");
    }
  }
}

/**
 * Verifies Origin / Referer on state-changing API requests against trusted request Host / X-Forwarded-Host.
 * Rejects `Origin: null` and cross-origin hosts while permitting non-browser clients omitting Origin/Referer.
 */
export function isAllowedApiOrigin(
  headers: IncomingHttpHeaders,
  appUrl?: string
): boolean {
  const originHeader = typeof headers.origin === "string" ? headers.origin.trim() : "";
  const refererHeader = typeof headers.referer === "string" ? headers.referer.trim() : "";

  if (originHeader.toLowerCase() === "null") {
    return false;
  }

  const candidate = originHeader || refererHeader;
  if (!candidate) {
    // Server-to-server / CLI / audit test fetches without browser Origin/Referer
    return true;
  }

  let parsedCandidate: URL;
  try {
    parsedCandidate = new URL(candidate);
  } catch {
    return false;
  }

  if (parsedCandidate.protocol !== "https:" && parsedCandidate.protocol !== "http:") {
    return false;
  }

  const candidateHost = parsedCandidate.host.toLowerCase();
  const allowedHosts = new Set<string>();

  const fwdHost = normalizeHostToken(headers["x-forwarded-host"]);
  const rawHost = normalizeHostToken(headers.host);
  if (fwdHost) allowedHosts.add(fwdHost);
  if (rawHost) allowedHosts.add(rawHost);

  if (appUrl) {
    try {
      const parsedAppUrl = new URL(appUrl);
      allowedHosts.add(parsedAppUrl.host.toLowerCase());
    } catch {
      // Ignore invalid APP_URL env value
    }
  }

  expandLoopbackHostAliases(allowedHosts);
  return allowedHosts.has(candidateHost);
}

export function createApiOriginGuardMiddleware(appUrl?: string) {
  return (req: Request, res: Response, next: NextFunction) => {
    const method = req.method.toUpperCase();
    if (method === "GET" || method === "HEAD") {
      return next();
    }
    if (!isAllowedApiOrigin(req.headers, appUrl)) {
      return res.status(403).json({
        error: "Cross-origin request rejected.",
      });
    }
    return next();
  };
}

/**
 * Strips query strings, fragments, and control/CRLF bytes before logging request paths.
 */
export function sanitizeRequestLogPath(rawUrl: unknown): string {
  const str = typeof rawUrl === "string" ? rawUrl : String(rawUrl ?? "/");
  const withoutQueryOrHash = str.split("?")[0].split("#")[0];
  return withoutQueryOrHash.replace(/[\x00-\x1F\x7F]/g, "").slice(0, 200) || "/";
}
