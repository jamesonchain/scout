import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { businessContacts, businesses } from "@/db/schema";
import type { ContactDraft } from "@/lib/contacts/build";

/**
 * Replaces a business's saved contacts with a fresh set and stamps when it
 * was enriched, so other workspaces reuse it for 14 days. In one
 * transaction: readers never see a half-written list.
 */
export async function saveBusinessContacts(businessId: string, contacts: ContactDraft[]): Promise<void> {
  await db.transaction(async (tx) => {
    await tx.delete(businessContacts).where(eq(businessContacts.businessId, businessId));
    if (contacts.length > 0) {
      await tx
        .insert(businessContacts)
        .values(contacts.map((c) => ({ ...c, businessId })))
        .onConflictDoNothing();
    }
    await tx.update(businesses).set({ enrichedAt: new Date() }).where(eq(businesses.id, businessId));
  });
}

/** A business's saved contacts, most confident first. */
export async function listBusinessContacts(businessId: string) {
  const rows = await db.select().from(businessContacts).where(eq(businessContacts.businessId, businessId));
  const rank = { high: 0, medium: 1, low: 2 } as const;
  return rows.sort((a, b) => rank[a.confidence] - rank[b.confidence]);
}
