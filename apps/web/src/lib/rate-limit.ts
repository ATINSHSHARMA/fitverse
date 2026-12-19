/**
 * Lightweight in-memory sliding-window rate limiter for server-side API routes.
 * Limits high-cost AI Vision, Voice, and Coach routes per authenticated user.
 */
const buckets = new Map<string, number[]>();

export function checkRateLimit(
  key: string,
  maxRequests: number = 20,
  windowMs: number = 60_000
): { allowed: boolean; remaining: number; retryAfterSec: number } {
  const now = Date.now();
  const windowStart = now - windowMs;
  const history = (buckets.get(key) ?? []).filter((ts) => ts > windowStart);

  if (history.length >= maxRequests) {
    const oldest = history[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    buckets.set(key, history);
    return { allowed: false, remaining: 0, retryAfterSec };
  }

  history.push(now);
  buckets.set(key, history);
  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - history.length),
    retryAfterSec: 0,
  };
}
