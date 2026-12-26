import "server-only";
import { createHash } from "node:crypto";
import { eq, inArray, sql } from "drizzle-orm";
import { routes } from "@/config/routes";
import { db } from "@/db";
import { businesses, creditLedger, leads, notifications } from "@/db/schema";
import { CHAIN_REFUND_NOTE, chainRefundKey, chainRefundMessage, planChainRefunds } from "@/lib/credits/chain-refund";
import { chainBrand } from "@/lib/leads/chains";
import { workspaceOwnerId } from "@/server/notifications/recipients";
import { unreachableRefundKey } from "./unreachable";

/**
 * Every chain lead that was charged a credit and not given it back yet,
 * grouped by workspace. Reads only.
 */
export async function findChainRefunds(): Promise<Map<string, string[]>> {
  const rows = await db
    .select({
      leadId: leads.id,
      workspaceId: creditLedger.workspaceId,
      name: businesses.name,
      domain: businesses.domain,
      city: businesses.city,
      brand: sql<string | null>`${businesses.raw} ->> 'brand'`,
      alreadyRefunded: sql<boolean>`exists (select 1 from ${creditLedger} r
        where r.idempotency_key in ('chain:' || ${leads.id}, 'unreachable:' || ${leads.id}))`,
    })
    .from(creditLedger)
    .innerJoin(leads, eq(leads.id, creditLedger.leadId))
    .innerJoin(businesses, eq(businesses.id, leads.businessId))
    .where(eq(creditLedger.reason, "lead_unlock"));
  return planChainRefunds(rows.map((row) => ({ ...row, chain: chainBrand(row) })));
}

/**
 * Gives one credit back per chain lead in the plan, keyed by lead so a
 * second run refunds nothing, then tells each workspace's owner once what
 * came back. Returns the credits refunded per workspace by this run.
 */
export async function applyChainRefunds(plan: Map<string, string[]>): Promise<Map<string, number>> {
  const refunded = new Map<string, number>();
  for (const [workspaceId, leadIds] of plan) {
    const given = await db.transaction(async (tx) => {
      // A lead refunded as unreachable since the plan was made keeps that one refund.
      const unreachable = await tx
        .select({ leadId: creditLedger.leadId })
        .from(creditLedger)
        .where(inArray(creditLedger.idempotencyKey, leadIds.map(unreachableRefundKey)));
      const skip = new Set(unreachable.map((r) => r.leadId));
      const owed = leadIds.filter((leadId) => !skip.has(leadId));
      if (owed.length === 0) return [];
      const rows = await tx
        .insert(creditLedger)
        .values(
          owed.map((leadId) => ({
            workspaceId,
            delta: 1,
            reason: "adjustment" as const,
            leadId,
            idempotencyKey: chainRefundKey(leadId),
            note: CHAIN_REFUND_NOTE,
          })),
        )
        .onConflictDoNothing({ target: creditLedger.idempotencyKey })
        .returning({ leadId: creditLedger.leadId });
      return rows.flatMap((r) => (r.leadId ? [r.leadId] : []));
    });
    if (given.length === 0) continue;
    refunded.set(workspaceId, given.length);
    const ownerId = await workspaceOwnerId(workspaceId);
    if (!ownerId) continue;
    const batch = createHash("sha256").update([...given].sort().join(",")).digest("hex").slice(0, 16);
    await db
      .insert(notifications)
      .values({
        workspaceId,
        userId: ownerId,
        type: "payment_received",
        title: chainRefundMessage(given.length),
        href: routes.settingsBilling,
        data: { credits: given.length, reason: "chain_refund" },
        dedupeKey: `chain_refund:${batch}`,
      })
      .onConflictDoNothing({ target: [notifications.userId, notifications.dedupeKey] });
  }
  return refunded;
}
