import type { Request, RequestHandler } from 'express';
import { TooManyRequestsError } from '../common/errors.js';

export interface RateLimitOptions {
  maxRequests: number;
  windowMs: number;
  keyGenerator?: (req: Request) => string;
  message?: string;
}

interface BucketEntry {
  hits: number[];
}

/**
 * Lightweight in-memory sliding-window rate limiter.
 * Suitable for single-instance deployments; replace with a shared store (e.g. Redis)
 * when scaling horizontally across multiple processes.
 */
export function createRateLimiter(options: RateLimitOptions): RequestHandler {
  const { maxRequests, windowMs, message } = options;
  const keyGenerator =
    options.keyGenerator ??
    ((req: Request) => req.ip || req.socket.remoteAddress || 'unknown');

  const buckets = new Map<string, BucketEntry>();

  const timer = setInterval(() => {
    const cutoff = Date.now() - windowMs;
    for (const [key, entry] of buckets.entries()) {
      const remaining = entry.hits.filter((ts) => ts > cutoff);
      if (remaining.length === 0) {
        buckets.delete(key);
      } else {
        entry.hits = remaining;
      }
    }
  }, Math.max(windowMs, 60_000));
  timer.unref();

  return (req, res, next) => {
    const now = Date.now();
    const cutoff = now - windowMs;
    const key = keyGenerator(req);

    const entry = buckets.get(key) ?? { hits: [] };
    entry.hits = entry.hits.filter((ts) => ts > cutoff);

    if (entry.hits.length >= maxRequests) {
      const oldest = entry.hits[0] ?? now;
      const retryAfterSeconds = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSeconds));
      next(new TooManyRequestsError(message, retryAfterSeconds));
      return;
    }

    entry.hits.push(now);
    buckets.set(key, entry);
    res.setHeader('X-RateLimit-Limit', String(maxRequests));
    res.setHeader('X-RateLimit-Remaining', String(Math.max(0, maxRequests - entry.hits.length)));
    next();
  };
}
