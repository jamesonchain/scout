import "server-only";
import * as Sentry from "@sentry/nextjs";
import { eq, inArray } from "drizzle-orm";
// web-push is CommonJS with no default export once bundled: import the namespace.
import * as webpush from "web-push";
import { db } from "@/db";
import { pushSubscriptions } from "@/db/schema";
import { env } from "@/env";
import { isGoneSubscription, type PushPayload } from "@/lib/notifications/push-payload";

let configured: boolean | null = null;

/** Web push needs all three VAPID values; without them push is quietly off. */
export function isPushConfigured(): boolean {
  if (configured === null) {
    configured = Boolean(env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY && env.VAPID_SUBJECT);
    if (configured) webpush.setVapidDetails(env.VAPID_SUBJECT!, env.VAPID_PUBLIC_KEY!, env.VAPID_PRIVATE_KEY!);
  }
  return configured;
}

/**
 * Sends a push to every device the user subscribed. Subscriptions the push
 * service reports as gone are deleted. Never throws. Returns how many
 * devices accepted the push.
 */
export async function sendPushToUser(userId: string, payload: PushPayload): Promise<number> {
  if (!isPushConfigured()) return 0;
  const devices = await db.select().from(pushSubscriptions).where(eq(pushSubscriptions.userId, userId));
  if (devices.length === 0) return 0;

  const body = JSON.stringify(payload);
  const gone: string[] = [];
  const delivered: string[] = [];
  await Promise.all(
    devices.map(async (device) => {
      try {
        await webpush.sendNotification(
          { endpoint: device.endpoint, keys: { p256dh: device.p256dh, auth: device.auth } },
          body,
          { TTL: 60 * 60 * 24, urgency: "normal", topic: payload.tag.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 32) || undefined },
        );
        delivered.push(device.id);
      } catch (error) {
        if (error instanceof webpush.WebPushError && isGoneSubscription(error.statusCode)) {
          gone.push(device.id);
        } else {
          Sentry.captureException(error, { tags: { area: "web_push" } });
        }
      }
    }),
  );
  if (gone.length > 0) await db.delete(pushSubscriptions).where(inArray(pushSubscriptions.id, gone));
  if (delivered.length > 0) {
    await db.update(pushSubscriptions).set({ lastUsedAt: new Date() }).where(inArray(pushSubscriptions.id, delivered));
  }
  return delivered.length;
}
