import "server-only";
import * as Sentry from "@sentry/nextjs";
import { lt, sql } from "drizzle-orm";
import { RATE_LIMITS, type RateLimitName } from "@/config/rate-limits";
import { db } from "@/db";
import { rateLimitBuckets } from "@/db/schema/rate-limits";
import { decide, rateLimitMessage, type RateLimitDecision } from "@/lib/rate-limit";

/** Share of calls that also sweep expired buckets, so the table stays small without a cron. */
const SWEEP_CHANCE = 0.01;

const ALLOW: RateLimitDecision = { allowed: true, remaining: 0, retryAfterSeconds: 0 };

/**
 * Counts `cost` units against a limit for `id` (a workspace, IP or email) in
 * one atomic upsert, and says whether this request fits. If the database
 * cannot be reached the request is allowed: a limiter outage must not take
 * sign in or the app down with it.
 */
export async function consumeRateLimit(name: RateLimitName, id: string, cost = 1): Promise<RateLimitDecision> {
  const rule = RATE_LIMITS[name];
  const now = new Date();
  const resetAt = new Date(now.getTime() + rule.windowSeconds * 1000);
  const expired = sql`${rateLimitBuckets.resetAt} <= ${now.toISOString()}::timestamptz`;
  try {
    const [row] = await db
      .insert(rateLimitBuckets)
      .values({ key: `${name}:${id}`, count: cost, resetAt })
      .onConflictDoUpdate({
        target: rateLimitBuckets.key,
        set: {
          count: sql`case when ${expired} then ${cost} else ${rateLimitBuckets.count} + ${cost} end`,
          resetAt: sql`case when ${expired} then excluded.reset_at else ${rateLimitBuckets.resetAt} end`,
        },
      })
      .returning({ count: rateLimitBuckets.count, resetAt: rateLimitBuckets.resetAt });

    if (Math.random() < SWEEP_CHANCE) {
      void db
        .delete(rateLimitBuckets)
        .where(lt(rateLimitBuckets.resetAt, now))
        .catch(() => undefined);
    }
    return row ? decide(row.count, rule.limit, row.resetAt, now) : ALLOW;
  } catch (error) {
    Sentry.captureException(error, { tags: { area: "rate_limit", limit: name } });
    return ALLOW;
  }
}

/** For server actions: null when the request fits, otherwise the message to show. */
export async function rateLimitError(name: RateLimitName, id: string, cost = 1): Promise<string | null> {
  const decision = await consumeRateLimit(name, id, cost);
  return decision.allowed ? null : rateLimitMessage(decision.retryAfterSeconds);
}
