import "server-only";
import * as Sentry from "@sentry/nextjs";
import { and, eq, gt, lt } from "drizzle-orm";
import { db } from "@/db";
import { providerCache } from "@/db/schema/provider-cache";

/** Share of writes that also sweep expired rows, so the table stays small without a cron. */
const SWEEP_CHANCE = 0.02;

/** A cached answer that has not expired, or undefined. Never throws: a cache outage only costs a call. */
export async function readCache<T>(key: string, now = new Date()): Promise<T | undefined> {
  try {
    const [row] = await db
      .select({ payload: providerCache.payload })
      .from(providerCache)
      .where(and(eq(providerCache.key, key), gt(providerCache.expiresAt, now)))
      .limit(1);
    return row ? (row.payload as T) : undefined;
  } catch (error) {
    Sentry.captureException(error, { tags: { area: "provider-cache" } });
    return undefined;
  }
}

/** Stores an answer for `ttlMs`, replacing any older one. Never throws. */
export async function writeCache(key: string, provider: string, payload: unknown, ttlMs: number, now = new Date()) {
  const expiresAt = new Date(now.getTime() + ttlMs);
  try {
    await db
      .insert(providerCache)
      .values({ key, provider, payload, expiresAt })
      .onConflictDoUpdate({ target: providerCache.key, set: { payload, expiresAt, provider, createdAt: now } });
    if (Math.random() < SWEEP_CHANCE) await db.delete(providerCache).where(lt(providerCache.expiresAt, now));
  } catch (error) {
    Sentry.captureException(error, { tags: { area: "provider-cache" } });
  }
}

/**
 * Returns the cached answer for `key`, or runs `load`, caches what it
 * returns and returns that. `hit` says which happened, so callers can skip
 * recording a cost they did not pay.
 */
export async function withCache<T>(
  key: string,
  provider: string,
  ttlMs: number,
  load: () => Promise<T>,
): Promise<{ value: T; hit: boolean }> {
  const cached = await readCache<T>(key);
  if (cached !== undefined) return { value: cached, hit: true };
  const value = await load();
  await writeCache(key, provider, value, ttlMs);
  return { value, hit: false };
}
