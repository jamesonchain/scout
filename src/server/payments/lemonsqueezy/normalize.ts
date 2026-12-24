import { z } from "zod";
import { PAID_PLAN_IDS, type PaidPlanId } from "@/config/billing";
import type { BillingEvent } from "@/server/payments/types";

/** Each paid plan's Lemon Squeezy variant id. */
export type LemonSqueezyVariants = Partial<Record<PaidPlanId, string>>;

const id = z.union([z.string(), z.number()]).transform(String);
const custom = z
  .record(z.string(), z.unknown())
  .nullish()
  .transform((value) => value ?? {});

/** The parts of a Lemon Squeezy webhook Scout reads. Unknown fields are ignored. */
export const lemonSqueezyWebhookSchema = z.object({
  meta: z.object({ event_name: z.string(), custom_data: custom }),
  data: z.object({
    type: z.string(),
    id,
    attributes: z.record(z.string(), z.unknown()),
  }),
});

export type LemonSqueezyWebhook = z.infer<typeof lemonSqueezyWebhookSchema>;

const orderSchema = z.object({
  status: z.string(),
  customer_id: id,
  currency: z.string(),
  subtotal: z.number().int(),
  tax: z.number().int(),
  total: z.number().int(),
  refunded_amount: z.number().int().default(0),
  created_at: z.string(),
  updated_at: z.string(),
  first_order_item: z.object({ variant_id: id }).nullish(),
});

const subscriptionSchema = z.object({
  status: z.string(),
  customer_id: id,
  variant_id: id,
  renews_at: z.string().nullish(),
  ends_at: z.string().nullish(),
});

const SUBSCRIPTION_EVENTS = new Set([
  "subscription_created",
  "subscription_updated",
  "subscription_cancelled",
  "subscription_resumed",
  "subscription_expired",
  "subscription_paused",
  "subscription_unpaused",
  "subscription_plan_changed",
]);

function planForVariant(variants: LemonSqueezyVariants, variantId: string | null | undefined): PaidPlanId | null {
  if (!variantId) return null;
  return PAID_PLAN_IDS.find((planId) => variants[planId] === variantId) ?? null;
}

const text = (data: Record<string, unknown>, key: string) => {
  const value = data[key];
  return typeof value === "string" && value ? value : null;
};

/**
 * Lemon Squeezy amounts include tax; Scout's refund totals are before tax,
 * like Polar's. Takes the pre tax share of a refunded total.
 */
export function preTaxShare(amount: number, order: { total: number; tax: number }): number {
  if (order.total <= 0) return 0;
  return Math.round((amount * (order.total - order.tax)) / order.total);
}

/**
 * Lemon Squeezy subscription statuses in the words Scout's billing uses
 * (Polar's). A cancelled subscription stays active until `ends_at`, the
 * end of the period already paid for; expired is the real end.
 */
function subscriptionStatus(status: string): { status: string; cancelAtPeriodEnd: boolean } {
  switch (status) {
    case "on_trial":
      return { status: "trialing", cancelAtPeriodEnd: false };
    case "cancelled":
      return { status: "active", cancelAtPeriodEnd: true };
    case "expired":
      return { status: "canceled", cancelAtPeriodEnd: false };
    default:
      return { status, cancelAtPeriodEnd: false };
  }
}

/**
 * The webhook's identity for storing it once. Lemon Squeezy sends no
 * delivery id, so it is the event, the resource and when the resource last
 * changed: a retry repeats it, a second partial refund does not.
 */
export function lemonSqueezyEventId(payload: LemonSqueezyWebhook): string {
  const updated = typeof payload.data.attributes.updated_at === "string" ? payload.data.attributes.updated_at : "";
  return `${payload.meta.event_name}:${payload.data.type}:${payload.data.id}:${updated}`;
}

/**
 * Turns a verified Lemon Squeezy webhook into the billing event Scout acts
 * on, or null for events it does not handle yet. The workspace, user and
 * checkout reference come from the checkout's custom data.
 *
 * Not handled yet: subscription renewals and their refunds
 * (subscription_payment_*), whose invoices don't say which plan they are
 * for (the subscription must be fetched first), and disputes.
 */
export function toLemonSqueezyEvent(payload: LemonSqueezyWebhook, variants: LemonSqueezyVariants): BillingEvent | null {
  const { event_name: event, custom_data: data } = payload.meta;

  if (event === "order_created" || event === "order_refunded") {
    const order = orderSchema.parse(payload.data.attributes);
    if (event === "order_refunded") {
      return {
        type: "order.refunded",
        refund: { providerOrderId: payload.data.id, refundedCents: preTaxShare(order.refunded_amount, order) },
      };
    }
    if (order.status !== "paid") return null;
    const planId = planForVariant(variants, order.first_order_item?.variant_id);
    if (!planId) return null;
    return {
      type: "order.paid",
      order: {
        providerOrderId: payload.data.id,
        providerCheckoutId: text(data, "checkout_ref"),
        providerCustomerId: order.customer_id,
        providerSubscriptionId: null,
        workspaceId: text(data, "workspace_id"),
        userId: text(data, "user_id"),
        planId,
        billingReason: planId === "pro_monthly" || planId === "pro_yearly" ? "subscription_create" : "purchase",
        currency: order.currency.toLowerCase(),
        amountCents: order.subtotal,
        taxCents: order.tax,
        paidAt: new Date(order.created_at),
      },
    };
  }

  if (SUBSCRIPTION_EVENTS.has(event)) {
    const subscription = subscriptionSchema.parse(payload.data.attributes);
    const planId = planForVariant(variants, subscription.variant_id);
    if (!planId) return null;
    const { status, cancelAtPeriodEnd } = subscriptionStatus(subscription.status);
    const periodEnd = cancelAtPeriodEnd || status === "canceled" ? subscription.ends_at : subscription.renews_at;
    return {
      type: "subscription.changed",
      subscription: {
        providerSubscriptionId: payload.data.id,
        providerCustomerId: subscription.customer_id,
        workspaceId: text(data, "workspace_id"),
        planId,
        status,
        currentPeriodEnd: periodEnd ? new Date(periodEnd) : null,
        cancelAtPeriodEnd,
      },
    };
  }

  return null;
}
