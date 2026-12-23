import "server-only";
import { eq } from "drizzle-orm";
import { NOTIFICATION_TYPES, type ChannelSettings, type NotificationType } from "@/config/notifications";
import { db } from "@/db";
import { notificationPreferences } from "@/db/schema";
import { resolveChannels } from "@/lib/notifications/channels";

export type PreferenceTable = Record<NotificationType, ChannelSettings>;

/** Every event with the channels it goes to for this user, defaults filled in. */
export async function getNotificationPreferences(userId: string): Promise<PreferenceTable> {
  const rows = await db.select().from(notificationPreferences).where(eq(notificationPreferences.userId, userId));
  const saved = new Map(rows.map((row) => [row.type, row]));
  return Object.fromEntries(
    NOTIFICATION_TYPES.map((type) => {
      const row = saved.get(type);
      return [type, resolveChannels(type, row ? { inApp: row.inApp, push: row.push, email: row.email } : null)];
    }),
  ) as PreferenceTable;
}

/** Saves the user's channels for one event. */
export async function saveNotificationPreference(
  userId: string,
  type: NotificationType,
  channels: ChannelSettings,
): Promise<void> {
  await db
    .insert(notificationPreferences)
    .values({ userId, type, ...channels })
    .onConflictDoUpdate({
      target: [notificationPreferences.userId, notificationPreferences.type],
      set: { ...channels, updatedAt: new Date() },
    });
}
