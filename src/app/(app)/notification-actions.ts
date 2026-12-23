"use server";

import { notificationIdSchema } from "@/lib/validation/notifications";
import { getInbox, markAllNotificationsRead, markNotificationRead, type Inbox } from "@/server/notifications/inbox";
import { requireWorkspace } from "@/server/workspaces/current";

/** The bell's latest contents, for refreshing without a page load. */
export async function getInboxAction(): Promise<Inbox> {
  const { user, workspace } = await requireWorkspace();
  return getInbox(user.id, workspace.id);
}

export async function markNotificationReadAction(id: string): Promise<{ ok: boolean }> {
  const parsed = notificationIdSchema.safeParse(id);
  if (!parsed.success) return { ok: false };
  const { user } = await requireWorkspace();
  return { ok: await markNotificationRead(user.id, parsed.data) };
}

export async function markAllNotificationsReadAction(): Promise<{ ok: true; marked: number }> {
  const { user, workspace } = await requireWorkspace();
  return { ok: true, marked: await markAllNotificationsRead(user.id, workspace.id) };
}
