import "server-only";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { doNotContact } from "@/db/schema";
import type { DoNotContactValue } from "@/lib/outreach/do-not-contact";
import { writeAudit } from "@/server/audit/log";

/** The workspace's do not contact list, newest first. */
export async function listDoNotContact(workspaceId: string) {
  return db
    .select({ id: doNotContact.id, kind: doNotContact.kind, value: doNotContact.value, reason: doNotContact.reason, createdAt: doNotContact.createdAt })
    .from(doNotContact)
    .where(eq(doNotContact.workspaceId, workspaceId))
    .orderBy(desc(doNotContact.createdAt));
}

/** Adds an entry; adding one already on the list changes nothing. */
export async function addDoNotContact(input: {
  workspaceId: string;
  actorId: string;
  entry: DoNotContactValue;
  reason: string | null;
}): Promise<void> {
  await db
    .insert(doNotContact)
    .values({ workspaceId: input.workspaceId, createdById: input.actorId, reason: input.reason, ...input.entry })
    .onConflictDoNothing();
  await writeAudit({
    action: "outreach.do_not_contact_added",
    workspaceId: input.workspaceId,
    actorId: input.actorId,
    metadata: { kind: input.entry.kind },
  });
}

/** Removes an entry from the workspace's list. */
export async function removeDoNotContact(input: { workspaceId: string; actorId: string; id: string }): Promise<boolean> {
  const rows = await db
    .delete(doNotContact)
    .where(and(eq(doNotContact.id, input.id), eq(doNotContact.workspaceId, input.workspaceId)))
    .returning({ id: doNotContact.id });
  if (rows.length > 0) {
    await writeAudit({ action: "outreach.do_not_contact_removed", workspaceId: input.workspaceId, actorId: input.actorId });
  }
  return rows.length > 0;
}
