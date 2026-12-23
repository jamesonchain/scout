import "server-only";
import { and, count, eq } from "drizzle-orm";
import { db } from "@/db";
import { pushSubscriptions } from "@/db/schema";

export type PushSubscriptionInput = { endpoint: string; p256dh: string; auth: string; userAgent?: string | null };

/**
 * Saves a browser's push subscription for the user. An endpoint belongs to
 * one browser, so a new sign-in on it moves the subscription to that user.
 */
export async function savePushSubscription(userId: string, input: PushSubscriptionInput): Promise<void> {
  const values = {
    userId,
    endpoint: input.endpoint,
    p256dh: input.p256dh,
    auth: input.auth,
    userAgent: input.userAgent?.slice(0, 300) ?? null,
  };
  await db
    .insert(pushSubscriptions)
    .values(values)
    .onConflictDoUpdate({ target: pushSubscriptions.endpoint, set: values });
}

/** Forgets one of the user's browsers. */
export async function deletePushSubscription(userId: string, endpoint: string): Promise<void> {
  await db
    .delete(pushSubscriptions)
    .where(and(eq(pushSubscriptions.userId, userId), eq(pushSubscriptions.endpoint, endpoint)));
}

/** How many browsers and devices will get this user's pushes. */
export async function countPushSubscriptions(userId: string): Promise<number> {
  const [row] = await db.select({ value: count() }).from(pushSubscriptions).where(eq(pushSubscriptions.userId, userId));
  return row?.value ?? 0;
}
