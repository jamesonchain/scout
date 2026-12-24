import "server-only";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { orders } from "@/db/schema/orders";
import { workspaces } from "@/db/schema/workspaces";
import { getCreditSummary } from "@/server/credits/ledger";
import { getPaymentProvider } from "@/server/payments";

export type BillingOrder = {
  id: string;
  planId: string;
  status: string;
  currency: string;
  amountCents: number;
  taxCents: number;
  refundedCents: number;
  chargebackCents: number;
  disputeStatus: string | null;
  creditsGranted: number;
  paidAt: Date | null;
  createdAt: Date;
};

export type BillingOverview = {
  planId: string | null;
  planRenewsAt: Date | null;
  subscriptionStatus: string | null;
  subscriptionPlanId: string | null;
  cancelAtPeriodEnd: boolean;
  hasBillingAccount: boolean;
  billingEnabled: boolean;
  credits: Awaited<ReturnType<typeof getCreditSummary>>;
  orders: BillingOrder[];
};

const ORDER_HISTORY_LIMIT = 50;

/** Everything the billing page shows: plan, credits and order history. */
export async function getBillingOverview(workspaceId: string): Promise<BillingOverview> {
  const [workspace] = await db
    .select({
      planId: workspaces.planId,
      planRenewsAt: workspaces.planRenewsAt,
      subscriptionStatus: workspaces.subscriptionStatus,
      subscriptionPlanId: workspaces.subscriptionPlanId,
      cancelAtPeriodEnd: workspaces.subscriptionCancelAtPeriodEnd,
      billingCustomerId: workspaces.billingCustomerId,
    })
    .from(workspaces)
    .where(eq(workspaces.id, workspaceId));
  if (!workspace) throw new Error(`Workspace ${workspaceId} not found.`);

  const [credits, history] = await Promise.all([
    getCreditSummary(workspaceId),
    db
      .select({
        id: orders.id,
        planId: orders.planId,
        status: orders.status,
        currency: orders.currency,
        amountCents: orders.amountCents,
        taxCents: orders.taxCents,
        refundedCents: orders.refundedCents,
        chargebackCents: orders.chargebackCents,
        disputeStatus: orders.disputeStatus,
        creditsGranted: orders.creditsGranted,
        paidAt: orders.paidAt,
        createdAt: orders.createdAt,
      })
      .from(orders)
      .where(eq(orders.workspaceId, workspaceId))
      .orderBy(desc(orders.createdAt))
      .limit(ORDER_HISTORY_LIMIT),
  ]);

  return {
    planId: workspace.planId,
    planRenewsAt: workspace.planRenewsAt,
    subscriptionStatus: workspace.subscriptionStatus,
    subscriptionPlanId: workspace.subscriptionPlanId,
    cancelAtPeriodEnd: workspace.cancelAtPeriodEnd,
    hasBillingAccount: workspace.billingCustomerId !== null,
    billingEnabled: getPaymentProvider() !== null,
    credits,
    orders: history,
  };
}

/** Whether the order from a checkout has arrived by webhook yet. */
export async function isCheckoutRecorded(workspaceId: string, checkoutId: string) {
  const [row] = await db
    .select({ id: orders.id })
    .from(orders)
    .where(and(eq(orders.workspaceId, workspaceId), eq(orders.providerCheckoutId, checkoutId)))
    .limit(1);
  return row !== undefined;
}

/** The plan and credits a returning checkout bought, once its payment is recorded; null until then. */
export async function getCheckoutOrder(workspaceId: string, checkoutId: string) {
  const [row] = await db
    .select({ planId: orders.planId, credits: orders.creditsGranted })
    .from(orders)
    .where(and(eq(orders.workspaceId, workspaceId), eq(orders.providerCheckoutId, checkoutId)))
    .limit(1);
  return row ?? null;
}

/** The provider order behind one of the workspace's orders, for its invoice link. */
export async function getOrderForInvoice(workspaceId: string, orderId: string) {
  const [row] = await db
    .select({ providerOrderId: orders.providerOrderId })
    .from(orders)
    .where(and(eq(orders.workspaceId, workspaceId), eq(orders.id, orderId)));
  return row ?? null;
}
