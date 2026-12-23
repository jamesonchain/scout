import "server-only";
import * as Sentry from "@sentry/nextjs";
import { and, eq, inArray } from "drizzle-orm";
import type { ChannelSettings, NotificationType } from "@/config/notifications";
import { db } from "@/db";
import { notificationPreferences, notifications, users } from "@/db/schema";
import { env } from "@/env";
import { sendEmail } from "@/lib/email/send";
import { deliverNotification, type NotifyDeps, type NotifyInput } from "./deliver";
import { sendPushToUser } from "./push";

/** The real database, push and email senders, for callers that need deliverNotification itself. */
export const notifyDeps: NotifyDeps = {
  appUrl: env.NEXT_PUBLIC_APP_URL,
  loadRecipients: async (userIds) =>
    db.select({ userId: users.id, email: users.email }).from(users).where(inArray(users.id, userIds)),
  loadPreferences: async (userIds: string[], type: NotificationType) => {
    const rows = await db
      .select()
      .from(notificationPreferences)
      .where(and(inArray(notificationPreferences.userId, userIds), eq(notificationPreferences.type, type)));
    return new Map<string, Partial<ChannelSettings>>(
      rows.map((row) => [row.userId, { inApp: row.inApp, push: row.push, email: row.email }]),
    );
  },
  record: async (rows) => {
    const inserted = await db
      .insert(notifications)
      .values(rows)
      .onConflictDoNothing({ target: [notifications.userId, notifications.dedupeKey] })
      .returning({ userId: notifications.userId });
    return new Set(inserted.map((row) => row.userId));
  },
  push: sendPushToUser,
  email: sendEmail,
  onError: (error, context) => Sentry.captureException(error, { tags: { area: "notify", ...context } }),
};

/**
 * Tells the given users about an event on the channels each of them chose.
 * Never throws: a notification must not break the action that caused it.
 */
export async function notify(input: NotifyInput): Promise<void> {
  try {
    await deliverNotification(input, notifyDeps);
  } catch (error) {
    Sentry.captureException(error, { tags: { area: "notify", type: input.type } });
    console.error("Notification failed", input.type, error);
  }
}
