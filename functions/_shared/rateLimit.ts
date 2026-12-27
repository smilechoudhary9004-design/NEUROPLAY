const buckets = new Map<string, { count: number; resetAt: number }>();

/**
 * Lightweight per-isolate rate limiter for Cloudflare Pages Functions.
 * Limits repeated sensitive API calls per caller/IP within a sliding window.
 */
export function isRateLimited(key: string, maxRequests = 30, windowMs = 60_000): boolean {
  const now = Date.now();
  const entry = buckets.get(key);
  if (!entry || entry.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return false;
  }
  entry.count += 1;
  return entry.count > maxRequests;
}
