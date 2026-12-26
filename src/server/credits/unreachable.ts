import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { creditLedger, leadEvents, leads } from "@/db/schema";
import { unreachableLeadIds } from "@/server/leads/reach";

/** Ledger key of the refund for a lead charged before Scout knew it couldn't be reached; one per lead, ever. */
export const unreachableRefundKey = (leadId: string) => `unreachable:${leadId}`;

/**
 * Gives back the credit spent on each lead of this business, in every
 * workspace, once the contact waterfall has found no way to reach it. A
 * lead is refunded once, by its ledger key, however often its contacts are
 * looked up again, and keeps what it unlocked (its scan and report).
 */
export async function refundUnreachableLeads(businessId: string): Promise<number> {
  const charged = await db
    .select({ leadId: creditLedger.leadId, workspaceId: creditLedger.workspaceId })
    .from(creditLedger)
    .innerJoin(leads, eq(leads.id, creditLedger.leadId))
    .where(
      and(
        eq(leads.businessId, businessId),
        eq(creditLedger.reason, "lead_unlock"),
        // Refunded before, as unreachable or as a chain lead: never twice.
        sql`not exists (select 1 from ${creditLedger} r
          where r.idempotency_key in ('unreachable:' || ${creditLedger.leadId}, 'chain:' || ${creditLedger.leadId}))`,
      ),
    );
  // The same rule as the lead's badge: a social page or a site link still counts as a way in.
  const none = await unreachableLeadIds(charged.flatMap((c) => (c.leadId ? [c.leadId] : [])));
  let refunded = 0;
  for (const { leadId, workspaceId } of charged) {
    if (!leadId || !none.has(leadId)) continue;
    const rows = await db
      .insert(creditLedger)
      .values({
        workspaceId,
        delta: 1,
        reason: "adjustment",
        leadId,
        idempotencyKey: unreachableRefundKey(leadId),
        note: "Refunded: Scout found no way to reach this business",
      })
      .onConflictDoNothing({ target: creditLedger.idempotencyKey })
      .returning({ id: creditLedger.id });
    if (rows.length === 0) continue;
    refunded++;
    await db.insert(leadEvents).values({ workspaceId, leadId, type: "credit_refunded" });
  }
  return refunded;
}
