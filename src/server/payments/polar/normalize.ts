import type { webhooks } from "@polar-sh/sdk/2026-10";
import { planForProduct, type productIdsByPlan } from "@/lib/billing/product-plans";
import type { BillingEvent } from "@/server/payments/types";

type ProductEnv = Parameters<typeof productIdsByPlan>[0];
type Metadata = Record<string, string | number | boolean> | null | undefined;

const SUBSCRIPTION_EVENTS = [
  "subscription.created",
  "subscription.updated",
  "subscription.active",
  "subscription.canceled",
  "subscription.uncanceled",
  "subscription.revoked",
  "subscription.past_due",
  "subscription.cycled",
] as const;

type SubscriptionPayload = Extract<webhooks.WebhookPayload, { type: (typeof SUBSCRIPTION_EVENTS)[number] }>;

function isSubscriptionPayload(payload: webhooks.WebhookPayload): payload is SubscriptionPayload {
  return (SUBSCRIPTION_EVENTS as readonly string[]).includes(payload.type);
}

function text(metadata: Metadata, key: string) {
  const value = metadata?.[key];
  return typeof value === "string" && value ? value : null;
}

/**
 * Turns a verified Polar webhook into the billing event Scout acts on, or
 * null for event types and products Scout ignores. The workspace comes from
 * the customer's external id, set to the workspace id at checkout, with the
 * checkout metadata as a fallback.
 */
export function toBillingEvent(payload: webhooks.WebhookPayload, products: ProductEnv): BillingEvent | null {
  if (payload.type === "order.paid") {
    const order = payload.data;
    const planId = planForProduct(products, order.product_id);
    if (!planId) return null;
    return {
      type: "order.paid",
      order: {
        providerOrderId: order.id,
        providerCheckoutId: order.checkout_id,
        providerCustomerId: order.customer_id,
        providerSubscriptionId: order.subscription_id,
        workspaceId: order.customer.external_id ?? text(order.metadata, "workspace_id"),
        userId: text(order.metadata, "user_id"),
        planId,
        billingReason: order.billing_reason,
        currency: order.currency,
        amountCents: order.net_amount,
        taxCents: order.tax_amount,
        paidAt: new Date(payload.timestamp),
      },
    };
  }

  if (payload.type === "order.refunded") {
    return {
      type: "order.refunded",
      refund: { providerOrderId: payload.data.id, refundedCents: payload.data.refunded_amount },
    };
  }

  if (isSubscriptionPayload(payload)) {
    const subscription = payload.data;
    const planId = planForProduct(products, subscription.product_id);
    if (!planId) return null;
    return {
      type: "subscription.changed",
      subscription: {
        providerSubscriptionId: subscription.id,
        providerCustomerId: subscription.customer_id,
        workspaceId: subscription.customer.external_id ?? text(subscription.metadata, "workspace_id"),
        planId,
        status: subscription.status,
        currentPeriodEnd: subscription.current_period_end ? new Date(subscription.current_period_end) : null,
        cancelAtPeriodEnd: subscription.cancel_at_period_end,
      },
    };
  }

  if (payload.type === "dispute.created" || payload.type === "dispute.updated") {
    const dispute = payload.data;
    return {
      type: "dispute.changed",
      dispute: {
        providerOrderId: dispute.order_id,
        status: dispute.status,
        amountCents: dispute.amount,
        lost: dispute.status === "lost",
      },
    };
  }

  return null;
}
