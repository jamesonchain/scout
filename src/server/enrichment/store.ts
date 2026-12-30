import "server-only";
import { eq, inArray, type SQLWrapper } from "drizzle-orm";
import { db } from "@/db";
import { businessContacts, businesses } from "@/db/schema";
import type { ContactDraft } from "@/lib/contacts/build";

/**
 * Replaces a business's saved contacts with a fresh set and stamps when it
 * was enriched, so other workspaces reuse it. In one transaction: readers
 * never see a half-written list. `complete: false` (a lookup failed and no
 * email or phone was found) saves what was found without the stamp, so the
 * next visit looks again.
 */
export async function saveBusinessContacts(businessId: string, contacts: ContactDraft[], { complete = true } = {}): Promise<void> {
  await db.transaction(async (tx) => {
    await tx.delete(businessContacts).where(eq(businessContacts.businessId, businessId));
    if (contacts.length > 0) {
      await tx
        .insert(businessContacts)
        .values(contacts.map((c) => ({ ...c, businessId })))
        .onConflictDoNothing();
    }
    if (complete) await tx.update(businesses).set({ enrichedAt: new Date() }).where(eq(businesses.id, businessId));
  });
}

/** A business's saved contacts, most confident first. */
export async function listBusinessContacts(business: string | SQLWrapper) {
  // A subquery for the business lets a page read contacts alongside the lead, not after it.
  const where = typeof business === "string" ? eq(businessContacts.businessId, business) : inArray(businessContacts.businessId, business);
  const rows = await db.select().from(businessContacts).where(where);
  const rank = { high: 0, medium: 1, low: 2 } as const;
  return rows.sort((a, b) => rank[a.confidence] - rank[b.confidence]);
}
