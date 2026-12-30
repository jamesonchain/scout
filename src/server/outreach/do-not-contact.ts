import "server-only";
import { and, desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { businessContacts, businesses, doNotContact } from "@/db/schema";
import { type DoNotContactValue, findBlock } from "@/lib/outreach/do-not-contact";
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

/**
 * The do not contact entry that covers a business, if any, checked against
 * its listing email and phone, its website's domain and every contact
 * enrichment saved for it.
 */
/** The workspace's do not contact entries, as findBlock reads them. */
export function listDoNotContactEntries(workspaceId: string) {
  return db.select({ kind: doNotContact.kind, value: doNotContact.value }).from(doNotContact).where(eq(doNotContact.workspaceId, workspaceId));
}

type BlockEntries = Awaited<ReturnType<typeof listDoNotContactEntries>>;

/**
 * The entry that blocks this business, from details a page already loaded:
 * its email, phone and domain and its saved contacts. No query, so the lead
 * page reads the entries alongside everything else.
 */
export function doNotContactBlockFor(
  entries: BlockEntries,
  business: { email: string | null; phone: string | null; domain: string | null },
  contacts: { kind: string; value: string }[],
): DoNotContactValue | null {
  if (entries.length === 0) return null;
  const saved = contacts.filter((c) => c.kind === "email" || c.kind === "phone" || c.kind === "whatsapp");
  return findBlock(entries, {
    emails: [business.email, ...saved.filter((c) => c.kind === "email").map((c) => c.value)].filter((v): v is string => Boolean(v)),
    phones: [business.phone, ...saved.filter((c) => c.kind !== "email").map((c) => c.value)].filter((v): v is string => Boolean(v)),
    domain: business.domain,
  });
}

export async function findDoNotContactBlock(workspaceId: string, businessId: string): Promise<DoNotContactValue | null> {
  const entries = await listDoNotContactEntries(workspaceId);
  if (entries.length === 0) return null;

  const [business] = await db
    .select({ email: businesses.email, phone: businesses.phone, domain: businesses.domain })
    .from(businesses)
    .where(eq(businesses.id, businessId))
    .limit(1);
  if (!business) return null;
  const saved = await db
    .select({ kind: businessContacts.kind, value: businessContacts.value })
    .from(businessContacts)
    .where(and(eq(businessContacts.businessId, businessId), inArray(businessContacts.kind, ["email", "phone", "whatsapp"])));

  return doNotContactBlockFor(entries, business, saved);
}
