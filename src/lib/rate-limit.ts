export type RateLimitDecision = {
  allowed: boolean;
  /** Units left in the current window. */
  remaining: number;
  /** Seconds until the window resets; 0 when allowed. */
  retryAfterSeconds: number;
};

/** Turns a bucket's count after this request into a verdict. */
export function decide(count: number, limit: number, resetAt: Date, now: Date): RateLimitDecision {
  const allowed = count <= limit;
  return {
    allowed,
    remaining: Math.max(0, limit - count),
    retryAfterSeconds: allowed ? 0 : Math.max(1, Math.ceil((resetAt.getTime() - now.getTime()) / 1000)),
  };
}

/** A friendly "slow down" message with how long to wait. */
export function rateLimitMessage(retryAfterSeconds: number): string {
  if (retryAfterSeconds < 60) return "You're going a bit fast. Try again in a few seconds.";
  const minutes = Math.ceil(retryAfterSeconds / 60);
  return `You're going a bit fast. Try again in ${minutes} ${minutes === 1 ? "minute" : "minutes"}.`;
}

/**
 * The visitor's IP address from proxy headers: Netlify's own
 * x-nf-client-connection-ip, then the first x-forwarded-for entry, then
 * x-real-ip. "unknown" when none is present, so such requests share one
 * bucket rather than skipping the limit.
 */
export function clientIp(headers: Headers): string {
  const netlify = headers.get("x-nf-client-connection-ip")?.trim();
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return netlify || forwarded || headers.get("x-real-ip")?.trim() || "unknown";
}
