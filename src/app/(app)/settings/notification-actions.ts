"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { routes } from "@/config/routes";
import { type ActionResult, fail, ok } from "@/lib/action-result";
import { buildPushPayload } from "@/lib/notifications/push-payload";
import { notificationPreferenceSchema, pushSubscriptionSchema } from "@/lib/validation/notifications";
import { requireUser } from "@/server/auth/session";
import { saveNotificationPreference } from "@/server/notifications/preferences";
import { isPushConfigured, sendPushToUser } from "@/server/notifications/push";
import { deletePushSubscription, savePushSubscription } from "@/server/notifications/subscriptions";

/** Saves the channels for one event. */
export async function saveNotificationPreferenceAction(input: unknown): Promise<ActionResult> {
  const parsed = notificationPreferenceSchema.safeParse(input);
  if (!parsed.success) return fail("That setting could not be saved. Please reload and try again.");
  const user = await requireUser();
  const { type, ...channels } = parsed.data;
  await saveNotificationPreference(user.id, type, channels);
  revalidatePath(routes.settingsNotifications);
  return ok();
}

/** Remembers this browser so pushes reach it. Called after the user allowed notifications. */
export async function subscribePushAction(subscription: unknown): Promise<ActionResult> {
  if (!isPushConfigured()) return fail("Push notifications are not set up on this server yet.");
  const parsed = pushSubscriptionSchema.safeParse(subscription);
  if (!parsed.success) return fail("This browser gave an unexpected push subscription. Please try again.");
  const user = await requireUser();
  await savePushSubscription(user.id, {
    endpoint: parsed.data.endpoint,
    p256dh: parsed.data.keys.p256dh,
    auth: parsed.data.keys.auth,
    userAgent: (await headers()).get("user-agent"),
  });
  revalidatePath(routes.settingsNotifications);
  return ok("Push notifications are on for this browser.");
}

/** Forgets this browser. */
export async function unsubscribePushAction(endpoint: string): Promise<ActionResult> {
  const parsed = pushSubscriptionSchema.shape.endpoint.safeParse(endpoint);
  if (!parsed.success) return ok();
  const user = await requireUser();
  await deletePushSubscription(user.id, parsed.data);
  revalidatePath(routes.settingsNotifications);
  return ok("Push notifications are off for this browser.");
}

/** Sends a test push to every browser the user turned push on in. */
export async function sendTestPushAction(): Promise<ActionResult> {
  if (!isPushConfigured()) return fail("Push notifications are not set up on this server yet.");
  const user = await requireUser();
  const delivered = await sendPushToUser(
    user.id,
    buildPushPayload({
      type: "scan_finished",
      title: "Test notification from Scout",
      body: "Push notifications work on this device.",
      href: routes.settingsNotifications,
      tag: "test",
    }),
  );
  return delivered > 0
    ? ok(delivered === 1 ? "Test sent. It should appear in a moment." : `Test sent to ${delivered} devices.`)
    : fail("No browser is set up for push yet. Turn on push notifications first.");
}
