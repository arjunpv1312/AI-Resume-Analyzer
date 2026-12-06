import type { Request, Response, NextFunction } from "express";

export interface TokenBucketOptions {
  /** Bucket identifier to isolate tiers (e.g. "api-global", "api-ai", "api-upload") */
  name: string;
  /** Maximum burst capacity of tokens */
  capacity: number;
  /** Continuous token refill rate per second */
  refillPerSecond: number;
  /** Error message returned when tokens are exhausted (HTTP 429) */
  message: string;
  /** Token cost per request (defaults to 1) */
  cost?: number;
  /** Maximum tracked client buckets in memory before stale pruning */
  maxEntries?: number;
  /** Idle expiration window in ms for inactive client buckets */
  idleTtlMs?: number;
}

interface BucketState {
  tokens: number;
  lastRefillMs: number;
}

function resolveClientIp(req: Request): string {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.trim().length > 0) {
    return forwarded.split(",")[0].trim().slice(0, 64);
  }
  if (Array.isArray(forwarded) && forwarded.length > 0) {
    return String(forwarded[0]).split(",")[0].trim().slice(0, 64);
  }
  return (req.ip || req.socket?.remoteAddress || "unknown").slice(0, 64);
}

/**
 * O(1) In-Memory Token Bucket Rate-Limiting Middleware.
 * Refills client token budgets continuously at `refillPerSecond` up to `capacity`,
 * emits `X-RateLimit-Remaining`, `X-RateLimit-Limit`, `X-RateLimit-Reset`, and `Retry-After`
 * headers, and defends all API routes against brute-force & credential stuffing bursts.
 */
export function createTokenBucketMiddleware(options: TokenBucketOptions) {
  const {
    name,
    capacity,
    refillPerSecond,
    message,
    cost = 1,
    maxEntries = 10_000,
    idleTtlMs = 30 * 60 * 1000,
  } = options;

  const buckets = new Map<string, BucketState>();
  let requestCounter = 0;

  function pruneStale(now: number) {
    for (const [key, state] of buckets.entries()) {
      if (now - state.lastRefillMs > idleTtlMs) {
        buckets.delete(key);
      }
    }
    // If still above capacity after TTL eviction, evict oldest entries (FIFO Map order)
    while (buckets.size >= maxEntries) {
      const oldestKey = buckets.keys().next().value;
      if (oldestKey === undefined) break;
      buckets.delete(oldestKey);
    }
  }

  return function tokenBucketLimiter(req: Request, res: Response, next: NextFunction) {
    const now = Date.now();
    requestCounter++;
    if (requestCounter % 250 === 0 || buckets.size >= maxEntries) {
      pruneStale(now);
    }

    const clientIp = resolveClientIp(req);
    const bucketKey = `${name}:${clientIp}`;

    let state = buckets.get(bucketKey);
    if (!state) {
      state = {
        tokens: capacity,
        lastRefillMs: now,
      };
    } else {
      const elapsedSeconds = Math.max(0, (now - state.lastRefillMs) / 1000);
      state.tokens = Math.min(capacity, state.tokens + elapsedSeconds * refillPerSecond);
      state.lastRefillMs = now;
      // Refresh LRU insertion order
      buckets.delete(bucketKey);
    }

    if (state.tokens < cost) {
      buckets.set(bucketKey, state);
      const deficit = cost - state.tokens;
      const retryAfterSeconds = Math.max(1, Math.ceil(deficit / refillPerSecond));
      const resetEpochSeconds = Math.ceil(now / 1000 + retryAfterSeconds);

      res.setHeader("X-RateLimit-Limit", String(capacity));
      res.setHeader("X-RateLimit-Remaining", "0");
      res.setHeader("X-RateLimit-Reset", String(resetEpochSeconds));
      res.setHeader("Retry-After", String(retryAfterSeconds));

      return res.status(429).json({
        error: message,
        retryAfterSeconds,
      });
    }

    state.tokens -= cost;
    buckets.set(bucketKey, state);

    const remaining = Math.max(0, Math.floor(state.tokens));
    const secondsToFull = Math.max(0, (capacity - state.tokens) / refillPerSecond);
    const resetEpochSeconds = Math.ceil(now / 1000 + secondsToFull);

    // If a broader bucket already ran in this request chain, report the tighter remaining budget
    const prevRemaining =
      typeof res.locals._rateLimitRemaining === "number"
        ? res.locals._rateLimitRemaining
        : Number.POSITIVE_INFINITY;

    if (remaining <= prevRemaining) {
      res.locals._rateLimitRemaining = remaining;
      res.setHeader("X-RateLimit-Limit", String(capacity));
      res.setHeader("X-RateLimit-Remaining", String(remaining));
      res.setHeader("X-RateLimit-Reset", String(resetEpochSeconds));
    }

    return next();
  };
}
