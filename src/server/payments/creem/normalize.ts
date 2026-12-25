import { z } from "zod";
import { PAID_PLAN_IDS, type PaidPlanId } from "@/config/billing";
import type { BillingEvent, SubscriptionState } from "@/server/payments/types";

/** Each paid plan's Creem product id. */
export type CreemProducts = Partial<Record<PaidPlanId, string>>;

const DAY_MS = 86_400_000;

const ref = z.union([z.string(), z.object({ id: z.string() }).passthrough()]).transform((v) => (typeof v === "string" ? v : v.id));
const metadata = z
  .record(z.string(), z.unknown())
  .nullish()
  .transform((v) => v ?? {});

/** Creem's webhook envelope. `id` is the event id; automatic retries keep it. */
export const creemWebhookSchema = z.object({
  id: z.string(),
  eventType: z.string(),
  created_at: z.union([z.number(), z.string()]).optional(),
  object: z.record(z.string(), z.unknown()),
});

export type CreemWebhook = z.infer<typeof creemWebhookSchema>;

const transactionSchema = z
  .object({
    id: z.string(),
    amount: z.number().int().optional(),
    amount_paid: z.number().int(),
    tax_amount: z.number().int().default(0),
    currency: z.string(),
    status: z.string().optional(),
    refunded_amount: z.number().int().nullish(),
    period_start: z.number().nullish(),
    created_at: z.union([z.number(), z.string()]).nullish(),
  })
  .passthrough();

const subscriptionSchema = z
  .object({
    id: z.string(),
    status: z.string(),
    product: ref,
    customer: ref,
    current_period_end_date: z.string().nullish(),
    created_at: z.string().nullish(),
    metadata,
    last_transaction: transactionSchema.nullish(),
  })
  .passthrough();

const checkoutSchema = z
  .object({
    id: z.string(),
    request_id: z.string().nullish(),
    product: ref,
    customer: ref,
    subscription: ref.nullish(),
    metadata,
    order: z
      .object({
        id: z.string(),
        status: z.string(),
        currency: z.string(),
        amount_paid: z.number().int(),
        tax_amount: z.number().int().default(0),
        transaction: ref,
        created_at: z.string().nullish(),
      })
      .passthrough(),
  })
  .passthrough();

const refundSchema = z
  .object({
    id: z.string(),
    status: z.string().optional(),
    refund_amount: z.number().int(),
    transaction: transactionSchema,
  })
  .passthrough();

const disputeSchema = z
  .object({
    id: z.string(),
    amount: z.number().int(),
    transaction: transactionSchema,
  })
  .passthrough();

/** Subscription events that only change the subscription's state. */
const SUBSCRIPTION_EVENTS = new Set([
  "subscription.active",
  "subscription.canceled",
  "subscription.scheduled_cancel",
  "subscription.expired",
  "subscription.past_due",
  "subscription.unpaid",
  "subscription.paused",
  "subscription.trialing",
  "subscription.update",
]);

const SUBSCRIPTION_PLANS: readonly PaidPlanId[] = ["pro_monthly", "pro_yearly"];

function planForProduct(products: CreemProducts, productId: string): PaidPlanId | null {
  return PAID_PLAN_IDS.find((planId) => products[planId] === productId) ?? null;
}

const text = (data: Record<string, unknown>, key: string) => {
  const value = data[key];
  return typeof value === "string" && value ? value : null;
};

const toDate = (value: number | string | null | undefined, fallback: Date) => {
  if (value === null || value === undefined) return fallback;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? fallback : date;
};

/** The pre tax part of an amount, given what the transaction charged in all and its tax. */
export function preTaxShare(amount: number, charged: { amount_paid: number; tax_amount: number }): number {
  if (charged.amount_paid <= 0) return 0;
  return Math.round((amount * (charged.amount_paid - charged.tax_amount)) / charged.amount_paid);
}

/**
 * Creem's subscription statuses in the words Scout's billing uses (Polar's).
 * A scheduled cancellation keeps Pro until the period ends. "Expired" means
 * a period ended without payment: Pro pauses until a payment succeeds.
 */
function subscriptionStatus(event: string, status: string): { status: string; cancelAtPeriodEnd: boolean } {
  if (event === "subscription.expired") return { status: "unpaid", cancelAtPeriodEnd: false };
  if (status === "scheduled_cancel" || event === "subscription.scheduled_cancel") return { status: "active", cancelAtPeriodEnd: true };
  return { status, cancelAtPeriodEnd: false };
}

function subscriptionState(
  event: string,
  subscription: z.infer<typeof subscriptionSchema>,
  planId: PaidPlanId,
): SubscriptionState {
  const { status, cancelAtPeriodEnd } = subscriptionStatus(event, subscription.status);
  return {
    providerSubscriptionId: subscription.id,
    providerCustomerId: subscription.customer,
    workspaceId: text(subscription.metadata, "workspace_id"),
    planId,
    status,
    currentPeriodEnd: subscription.current_period_end_date ? new Date(subscription.current_period_end_date) : null,
    cancelAtPeriodEnd,
  };
}

/**
 * True when a subscription payment renews it rather than starting it: its
 * period starts more than a day after the subscription was created. Creem
 * sends subscription.paid for both, with no flag to tell them apart.
 */
export function isRenewal(subscriptionCreatedAt: string | null | undefined, periodStart: number | null | undefined): boolean {
  if (!subscriptionCreatedAt || !periodStart) return false;
  const created = Date.parse(subscriptionCreatedAt);
  return Number.isFinite(created) && periodStart - created > DAY_MS;
}

/**
 * Turns a verified Creem webhook into the billing events Scout acts on, in
 * order; empty for events Scout ignores. Orders are keyed by Creem's
 * transaction id, so a first payment that arrives both as
 * checkout.completed and as subscription.paid is recorded, and paid for,
 * once. The workspace and buyer come from the checkout's metadata.
 */
export function toCreemEvents(payload: CreemWebhook, products: CreemProducts, now = new Date()): BillingEvent[] {
  const event = payload.eventType;

  if (event === "checkout.completed") {
    const checkout = checkoutSchema.parse(payload.object);
    if (checkout.order.status !== "paid") return [];
    const planId = planForProduct(products, checkout.product);
    if (!planId) return [];
    const subscription = SUBSCRIPTION_PLANS.includes(planId) ? (checkout.subscription ?? null) : null;
    return [
      {
        type: "order.paid",
        order: {
          providerOrderId: checkout.order.transaction,
          providerCheckoutId: checkout.id,
          providerCustomerId: checkout.customer,
          providerSubscriptionId: subscription,
          workspaceId: text(checkout.metadata, "workspace_id"),
          userId: text(checkout.metadata, "user_id"),
          planId,
          billingReason: subscription ? "subscription_create" : "purchase",
          currency: checkout.order.currency.toLowerCase(),
          amountCents: checkout.order.amount_paid - checkout.order.tax_amount,
          taxCents: checkout.order.tax_amount,
          paidAt: toDate(checkout.order.created_at, now),
        },
      },
    ];
  }

  if (event === "subscription.paid") {
    const subscription = subscriptionSchema.parse(payload.object);
    const planId = planForProduct(products, subscription.product);
    if (!planId) return [];
    const state = subscriptionState(event, subscription, planId);
    const payment = subscription.last_transaction;
    if (!payment || (payment.status && payment.status !== "paid")) return [{ type: "subscription.changed", subscription: state }];
    return [
      {
        type: "order.paid",
        order: {
          providerOrderId: payment.id,
          providerCheckoutId: null,
          providerCustomerId: subscription.customer,
          providerSubscriptionId: subscription.id,
          workspaceId: state.workspaceId,
          userId: text(subscription.metadata, "user_id"),
          planId,
          billingReason: isRenewal(subscription.created_at, payment.period_start) ? "subscription_cycle" : "subscription_create",
          currency: payment.currency.toLowerCase(),
          amountCents: payment.amount_paid - payment.tax_amount,
          taxCents: payment.tax_amount,
          paidAt: toDate(payment.created_at, now),
        },
      },
      { type: "subscription.changed", subscription: state },
    ];
  }

  if (SUBSCRIPTION_EVENTS.has(event)) {
    const subscription = subscriptionSchema.parse(payload.object);
    const planId = planForProduct(products, subscription.product);
    if (!planId) return [];
    return [{ type: "subscription.changed", subscription: subscriptionState(event, subscription, planId) }];
  }

  if (event === "refund.created") {
    const refund = refundSchema.parse(payload.object);
    if (refund.status && refund.status !== "succeeded") return [];
    const { transaction } = refund;
    // The transaction's running total covers earlier partial refunds too.
    const refunded = Math.max(transaction.refunded_amount ?? 0, refund.refund_amount);
    return [
      {
        type: "order.refunded",
        refund: { providerOrderId: transaction.id, refundedCents: preTaxShare(Math.min(refunded, transaction.amount_paid), transaction) },
      },
    ];
  }

  if (event === "dispute.created") {
    const dispute = disputeSchema.parse(payload.object);
    // Creem takes the money back when the dispute opens (the transaction
    // turns to "chargeback") and sends no later outcome, so it counts as lost.
    const lost = dispute.transaction.status === "chargeback";
    return [
      {
        type: "dispute.changed",
        dispute: {
          providerOrderId: dispute.transaction.id,
          status: lost ? "chargeback" : "opened",
          amountCents: preTaxShare(Math.min(dispute.amount, dispute.transaction.amount_paid), dispute.transaction),
          lost,
        },
      },
    ];
  }

  return [];
}
