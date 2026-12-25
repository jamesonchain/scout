import "server-only";
import * as Sentry from "@sentry/nextjs";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { orders } from "@/db/schema/orders";
import { users } from "@/db/schema/users";
import { workspaces } from "@/db/schema/workspaces";
import { providerFee } from "@/config/billing";
import { getPlan } from "@/config/plans";
import { creditReasonForOrder } from "@/lib/billing/credit-reason";
import { estimateProviderFeeCents } from "@/lib/billing/fees";
import { formatMoney } from "@/lib/format";
import { paymentReceivedMessage } from "@/lib/notifications/messages";
import { writeAudit } from "@/server/audit/log";
import { sendPlanWelcome } from "@/server/billing/plan-welcome";
import { syncWorkspacePlan } from "@/server/billing/sync-plan";
import { grantCredits, lockWorkspaceCredits } from "@/server/credits/ledger";
import { notify } from "@/server/notifications/notify";
import type { PaidOrder } from "@/server/payments/types";

export type HandlerResult = { status: "processed" } | { status: "ignored"; reason: string };

/**
 * Records a paid order and grants its credits through the ledger, then
 * updates the workspace's plan. Safe to run more than once for the same
 * order: the order row is unique per provider order and the grant has a key.
 */
export async function handleOrderPaid(provider: string, order: PaidOrder): Promise<HandlerResult> {
  const workspaceId = order.workspaceId ?? (await workspaceForSubscription(order.providerSubscriptionId));
  if (!workspaceId) return { status: "ignored", reason: "The order names no workspace." };
  const plan = getPlan(order.planId);

  const result = await db.transaction(async (tx) => {
    const [workspace] = await tx
      .select({ id: workspaces.id, ownerId: workspaces.ownerId })
      .from(workspaces)
      .where(eq(workspaces.id, workspaceId));
    if (!workspace) return { status: "ignored" as const, reason: `Workspace ${workspaceId} does not exist.` };
    await lockWorkspaceCredits(tx, workspaceId);

    // The buyer may have been deleted since checkout; keep the order either way.
    const [buyer] = order.userId
      ? await tx.select({ id: users.id }).from(users).where(eq(users.id, order.userId))
      : [];

    await tx
      .insert(orders)
      .values({
        workspaceId,
        userId: buyer?.id ?? null,
        planId: order.planId,
        provider,
        providerOrderId: order.providerOrderId,
        providerCheckoutId: order.providerCheckoutId,
        providerCustomerId: order.providerCustomerId,
        providerSubscriptionId: order.providerSubscriptionId,
        billingReason: order.billingReason,
        status: "paid",
        currency: order.currency,
        amountCents: order.amountCents,
        taxCents: order.taxCents,
        feeCents: estimateProviderFeeCents(order.amountCents + order.taxCents, providerFee(provider)),
        paidAt: order.paidAt,
      })
      // The same payment can arrive twice under different events (Creem sends
      // a first subscription payment as a checkout and as a subscription
      // payment): keep the first, and fill in the checkout id if it lacked one.
      .onConflictDoUpdate({
        target: [orders.provider, orders.providerOrderId],
        set: { providerCheckoutId: sql`coalesce(${orders.providerCheckoutId}, excluded.provider_checkout_id)` },
      });

    const [saved] = await tx
      .select({ id: orders.id, creditsGranted: orders.creditsGranted })
      .from(orders)
      .where(and(eq(orders.provider, provider), eq(orders.providerOrderId, order.providerOrderId)));
    if (!saved) throw new Error(`Order ${order.providerOrderId} was not saved.`);

    const firstGrant = saved.creditsGranted === 0;
    if (firstGrant) {
      await grantCredits(
        {
          workspaceId,
          amount: plan.credits,
          reason: creditReasonForOrder(order.planId, order.billingReason),
          idempotencyKey: `order:${provider}:${order.providerOrderId}`,
          orderId: saved.id,
          actorId: buyer?.id,
          note: plan.name,
        },
        tx,
      );
      await tx.update(orders).set({ creditsGranted: plan.credits }).where(eq(orders.id, saved.id));
    }

    await tx
      .update(workspaces)
      .set({
        billingCustomerId: order.providerCustomerId,
        // A paid subscription order means the subscription is active, and the
        // first one can arrive before the subscription event.
        ...(order.providerSubscriptionId
          ? {
              subscriptionId: order.providerSubscriptionId,
              subscriptionPlanId: order.planId,
              subscriptionStatus: "active",
            }
          : {}),
      })
      .where(eq(workspaces.id, workspaceId));
    await syncWorkspacePlan(tx, workspaceId);

    await writeAudit(
      {
        action: "billing.order_paid",
        workspaceId,
        actorId: buyer?.id ?? null,
        actorType: "webhook",
        targetType: "order",
        targetId: saved.id,
        metadata: { planId: order.planId, amountCents: order.amountCents, credits: plan.credits },
      },
      tx,
    );
    return { status: "processed" as const, orderId: saved.id, notify: [workspace.ownerId, buyer?.id], buyerId: buyer?.id ?? null, firstGrant };
  });
  if (result.status !== "processed") return result;

  // After the commit: the payment stands even if the notification fails. The key sends it once per order.
  await notify({
    type: "payment_received",
    workspaceId,
    userIds: result.notify.filter((id): id is string => Boolean(id)),
    ...paymentReceivedMessage({
      orderId: result.orderId,
      productName: plan.name,
      amount: formatMoney(order.amountCents + order.taxCents, order.currency),
      credits: plan.credits,
    }),
    data: { orderId: result.orderId },
  });

  // A new plan or top up gets a welcome email, once; renewals don't. A failed email never fails the payment.
  if (result.firstGrant && creditReasonForOrder(order.planId, order.billingReason) !== "subscription_renewal") {
    await sendPlanWelcome({
      workspaceId,
      orderId: result.orderId,
      buyerId: result.buyerId,
      planId: order.planId,
      amount: formatMoney(order.amountCents + order.taxCents, order.currency),
    }).catch((error: unknown) => Sentry.captureException(error, { tags: { area: "plan_welcome", orderId: result.orderId } }));
  }
  return { status: "processed" };
}

/** The workspace a subscription belongs to, for a renewal whose payment carries no workspace. */
async function workspaceForSubscription(subscriptionId: string | null): Promise<string | null> {
  if (!subscriptionId) return null;
  const [row] = await db
    .select({ id: workspaces.id })
    .from(workspaces)
    .where(eq(workspaces.subscriptionId, subscriptionId))
    .limit(1);
  return row?.id ?? null;
}
