import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { creditLedger } from "@/db/schema/credit-ledger";
import { orders } from "@/db/schema/orders";
import { orderStatusAfterRefund } from "@/lib/billing/order-status";
import { creditsToRevoke } from "@/lib/billing/refund-credits";
import { writeAudit } from "@/server/audit/log";
import type { HandlerResult } from "@/server/billing/order-paid";
import { syncWorkspacePlan } from "@/server/billing/sync-plan";
import { getCreditBalance, lockWorkspaceCredits } from "@/server/credits/ledger";

/** Credits already taken back from an order for refunds and chargebacks. */
export async function revokedForOrder(tx: Parameters<typeof syncWorkspacePlan>[0], orderId: string) {
  const [row] = await tx
    .select({ revoked: sql<number>`coalesce(-sum(${creditLedger.delta}), 0)::int` })
    .from(creditLedger)
    .where(and(eq(creditLedger.orderId, orderId), eq(creditLedger.reason, "refund_revoke")));
  return row?.revoked ?? 0;
}

/**
 * Records a refund and takes back the matching share of the order's credits
 * through the ledger, never more than the workspace still holds. A full
 * refund of a plan purchase also ends that plan. The ledger key includes the
 * running refund total, so a repeated webhook changes nothing.
 */
export async function handleOrderRefunded(
  provider: string,
  refund: { providerOrderId: string; refundedCents: number },
): Promise<HandlerResult> {
  return db.transaction(async (tx) => {
    const [order] = await tx
      .select()
      .from(orders)
      .where(and(eq(orders.provider, provider), eq(orders.providerOrderId, refund.providerOrderId)));
    // The paid webhook may still be on its way: fail so the provider retries.
    if (!order) throw new Error(`Refund for unknown order ${refund.providerOrderId}.`);

    await lockWorkspaceCredits(tx, order.workspaceId);
    const refundedCents = Math.max(order.refundedCents, refund.refundedCents);
    await tx
      .update(orders)
      .set({
        refundedCents,
        status: orderStatusAfterRefund(order.amountCents, refundedCents),
        refundedAt: refundedCents > order.refundedCents ? new Date() : order.refundedAt,
      })
      .where(eq(orders.id, order.id));

    const revoke = creditsToRevoke({
      creditsGranted: order.creditsGranted,
      amountCents: order.amountCents,
      refundedCents: refundedCents + order.chargebackCents,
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
          idempotencyKey: `refund:${order.id}:${refundedCents}`,
          note: "Refund",
        })
        .onConflictDoNothing({ target: creditLedger.idempotencyKey });
    }
    await syncWorkspacePlan(tx, order.workspaceId);

    await writeAudit(
      {
        action: "billing.order_refunded",
        workspaceId: order.workspaceId,
        actorType: "webhook",
        targetType: "order",
        targetId: order.id,
        metadata: { refundedCents, creditsRevoked: revoke },
      },
      tx,
    );
    return { status: "processed" as const };
  });
}
