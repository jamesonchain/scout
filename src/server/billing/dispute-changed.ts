import "server-only";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { creditLedger } from "@/db/schema/credit-ledger";
import { orders } from "@/db/schema/orders";
import { creditsToRevoke } from "@/lib/billing/refund-credits";
import { writeAudit } from "@/server/audit/log";
import type { HandlerResult } from "@/server/billing/order-paid";
import { revokedForOrder } from "@/server/billing/order-refunded";
import { syncWorkspacePlan } from "@/server/billing/sync-plan";
import { getCreditBalance, lockWorkspaceCredits } from "@/server/credits/ledger";
import type { OrderDispute } from "@/server/payments/types";

/**
 * Tracks a chargeback on an order. While open it is only recorded; once lost
 * the money is gone, so the amount counts as a chargeback, the order's
 * remaining credits are taken back and its plan ends.
 */
export async function handleDisputeChanged(provider: string, dispute: OrderDispute): Promise<HandlerResult> {
  return db.transaction(async (tx) => {
    const [order] = await tx
      .select()
      .from(orders)
      .where(and(eq(orders.provider, provider), eq(orders.providerOrderId, dispute.providerOrderId)));
    if (!order) throw new Error(`Dispute for unknown order ${dispute.providerOrderId}.`);

    await lockWorkspaceCredits(tx, order.workspaceId);
    const chargebackCents = dispute.lost ? dispute.amountCents : 0;
    await tx.update(orders).set({ disputeStatus: dispute.status, chargebackCents }).where(eq(orders.id, order.id));

    let revoke = 0;
    if (dispute.lost) {
      revoke = creditsToRevoke({
        creditsGranted: order.creditsGranted,
        amountCents: order.amountCents,
        refundedCents: order.refundedCents + chargebackCents,
        alreadyRevoked: await revokedForOrder(tx, order.id),
        balance: await getCreditBalance(order.workspaceId, tx),
      });
      if (revoke > 0) {
        await tx
          .insert(creditLedger)
          .values({
            workspaceId: order.workspaceId,
            delta: -revoke,
            reason: "refund_revoke",
            orderId: order.id,
            idempotencyKey: `chargeback:${order.id}`,
            note: "Chargeback",
          })
          .onConflictDoNothing({ target: creditLedger.idempotencyKey });
      }
    }
    await syncWorkspacePlan(tx, order.workspaceId);

    await writeAudit(
      {
        action: "billing.dispute_changed",
        workspaceId: order.workspaceId,
        actorType: "webhook",
        targetType: "order",
        targetId: order.id,
        metadata: { status: dispute.status, chargebackCents, creditsRevoked: revoke },
      },
      tx,
    );
    return { status: "processed" as const };
  });
}
