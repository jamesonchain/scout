import "server-only";
import { and, count, desc, eq, isNull } from "drizzle-orm";
import { NOTIFICATION_LIST_LIMIT, type NotificationType } from "@/config/notifications";
import { db } from "@/db";
import { notifications } from "@/db/schema";

export type InboxItem = {
  id: string;
  type: NotificationType;
  title: string;
  body: string | null;
  href: string | null;
  read: boolean;
  createdAt: string;
};

export type Inbox = { unread: number; items: InboxItem[] };

const visibleTo = (userId: string, workspaceId: string) =>
  and(eq(notifications.userId, userId), eq(notifications.workspaceId, workspaceId), eq(notifications.showInApp, true));

/** The bell's contents: the latest notifications in this workspace and how many are unread. */
export async function getInbox(userId: string, workspaceId: string): Promise<Inbox> {
  const [rows, [unread]] = await Promise.all([
    db
      .select({
        id: notifications.id,
        type: notifications.type,
        title: notifications.title,
        body: notifications.body,
        href: notifications.href,
        readAt: notifications.readAt,
        createdAt: notifications.createdAt,
      })
      .from(notifications)
      .where(visibleTo(userId, workspaceId))
      .orderBy(desc(notifications.createdAt))
      .limit(NOTIFICATION_LIST_LIMIT),
    db
      .select({ value: count() })
      .from(notifications)
      .where(and(visibleTo(userId, workspaceId), isNull(notifications.readAt))),
  ]);
  return {
    unread: unread?.value ?? 0,
    items: rows.map(({ readAt, createdAt, ...row }) => ({
      ...row,
      read: readAt !== null,
      createdAt: createdAt.toISOString(),
    })),
  };
}

/** Marks one of the user's notifications read. Returns false when it is not theirs. */
export async function markNotificationRead(userId: string, id: string): Promise<boolean> {
  const rows = await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(and(eq(notifications.id, id), eq(notifications.userId, userId), isNull(notifications.readAt)))
    .returning({ id: notifications.id });
  if (rows.length > 0) return true;
  const [existing] = await db
    .select({ id: notifications.id })
    .from(notifications)
    .where(and(eq(notifications.id, id), eq(notifications.userId, userId)))
    .limit(1);
  return Boolean(existing);
}

/** Marks everything in this workspace's inbox read. */
export async function markAllNotificationsRead(userId: string, workspaceId: string): Promise<number> {
  const rows = await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(and(visibleTo(userId, workspaceId), isNull(notifications.readAt)))
    .returning({ id: notifications.id });
  return rows.length;
}
