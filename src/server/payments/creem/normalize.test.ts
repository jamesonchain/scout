import { describe, expect, it } from "vitest";
import { creemWebhookSchema, isRenewal, preTaxShare, toCreemEvents } from "./normalize";

const products = { starter: "prod_starter", pro_monthly: "prod_pro_m", pro_yearly: "prod_pro_y", agency: "prod_agency", topup: "prod_topup" };
const meta = { workspace_id: "ws_1", user_id: "usr_1", plan_id: "starter" };
const customer = { id: "cust_1", object: "customer", email: "buyer@example.com" };

const webhook = (eventType: string, object: Record<string, unknown>) =>
  creemWebhookSchema.parse({ id: "evt_1", eventType, created_at: 1_766_000_000_000, object });

const checkout = (product: string, extra: Record<string, unknown> = {}) => ({
  id: "ch_1",
  object: "checkout",
  request_id: "req",
  product: { id: product, name: "Plan" },
  customer,
  metadata: meta,
  status: "completed",
  order: {
    id: "ord_1",
    status: "paid",
    type: "onetime",
    currency: "USD",
    amount: 2900,
    sub_total: 2900,
    tax_amount: 580,
    amount_paid: 3480,
    transaction: "tran_1",
    created_at: "2026-12-25T09:00:00.000Z",
  },
  ...extra,
});

const subscription = (extra: Record<string, unknown> = {}) => ({
  id: "sub_1",
  object: "subscription",
  status: "active",
  product: { id: "prod_pro_m" },
  customer,
  current_period_end_date: "2027-01-25T09:00:00.000Z",
  created_at: "2026-12-25T09:00:00.000Z",
  metadata: { workspace_id: "ws_1", user_id: "usr_1" },
  ...extra,
});

const payment = (periodStart: string, extra: Record<string, unknown> = {}) => ({
  id: "tran_2",
  object: "transaction",
  amount: 4900,
  amount_paid: 4900,
  tax_amount: 0,
  currency: "USD",
  type: "invoice",
  status: "paid",
  refunded_amount: 0,
  customer: null,
  period_start: Date.parse(periodStart),
  created_at: Date.parse(periodStart),
  ...extra,
});

describe("toCreemEvents", () => {
  it("turns a paid checkout into order.paid keyed by its transaction, before tax", () => {
    expect(toCreemEvents(webhook("checkout.completed", checkout("prod_starter")), products)).toEqual([
      {
        type: "order.paid",
        order: {
          providerOrderId: "tran_1",
          providerCheckoutId: "ch_1",
          providerCustomerId: "cust_1",
          providerSubscriptionId: null,
          workspaceId: "ws_1",
          userId: "usr_1",
          planId: "starter",
          billingReason: "purchase",
          currency: "usd",
          amountCents: 2900,
          taxCents: 580,
          paidAt: new Date("2026-12-25T09:00:00.000Z"),
        },
      },
    ]);
  });

  it("links a Pro checkout to its subscription", () => {
    const [event] = toCreemEvents(webhook("checkout.completed", checkout("prod_pro_y", { subscription: { id: "sub_9" } })), products);
    expect(event).toMatchObject({ order: { planId: "pro_yearly", providerSubscriptionId: "sub_9", billingReason: "subscription_create" } });
  });

  it("ignores unpaid checkouts and products Scout doesn't sell", () => {
    const unpaid = checkout("prod_starter");
    unpaid.order.status = "pending";
    expect(toCreemEvents(webhook("checkout.completed", unpaid), products)).toEqual([]);
    expect(toCreemEvents(webhook("checkout.completed", checkout("prod_other")), products)).toEqual([]);
  });

  it("records the first subscription payment under the same transaction as its checkout, not as a renewal", () => {
    const events = toCreemEvents(
      webhook("subscription.paid", subscription({ last_transaction: payment("2026-12-25T09:00:05.000Z", { id: "tran_1" }) })),
      products,
    );
    expect(events.map((e) => e.type)).toEqual(["order.paid", "subscription.changed"]);
    expect(events[0]).toMatchObject({ order: { providerOrderId: "tran_1", billingReason: "subscription_create", planId: "pro_monthly" } });
  });

  it("grants a renewal and moves the period on", () => {
    const events = toCreemEvents(
      webhook("subscription.paid", subscription({ current_period_end_date: "2027-02-25T09:00:00.000Z", last_transaction: payment("2027-01-25T09:00:00.000Z") })),
      products,
    );
    expect(events[0]).toMatchObject({
      type: "order.paid",
      order: { providerOrderId: "tran_2", billingReason: "subscription_cycle", amountCents: 4900, workspaceId: "ws_1", providerSubscriptionId: "sub_1" },
    });
    expect(events[1]).toMatchObject({
      type: "subscription.changed",
      subscription: { status: "active", currentPeriodEnd: new Date("2027-02-25T09:00:00.000Z") },
    });
  });

  it("maps subscription events to Scout's statuses", () => {
    const state = (eventType: string, status: string) =>
      toCreemEvents(webhook(eventType, subscription({ status })), products)[0];
    expect(state("subscription.active", "active")).toMatchObject({ subscription: { status: "active", cancelAtPeriodEnd: false } });
    expect(state("subscription.scheduled_cancel", "scheduled_cancel")).toMatchObject({ subscription: { status: "active", cancelAtPeriodEnd: true } });
    expect(state("subscription.canceled", "canceled")).toMatchObject({ subscription: { status: "canceled" } });
    expect(state("subscription.expired", "active")).toMatchObject({ subscription: { status: "unpaid" } });
    expect(state("subscription.past_due", "past_due")).toMatchObject({ subscription: { status: "past_due" } });
  });

  it("turns a refund into the transaction's pre tax refund total", () => {
    const refund = {
      id: "ref_1",
      object: "refund",
      status: "succeeded",
      refund_amount: 3480,
      refund_currency: "USD",
      transaction: { id: "tran_1", amount: 2900, amount_paid: 3480, tax_amount: 580, currency: "USD", refunded_amount: 3480 },
    };
    expect(toCreemEvents(webhook("refund.created", refund), products)).toEqual([
      { type: "order.refunded", refund: { providerOrderId: "tran_1", refundedCents: 2900 } },
    ]);
  });

  it("counts a dispute as a lost chargeback once Creem has taken the money", () => {
    const dispute = {
      id: "disp_1",
      object: "dispute",
      amount: 3480,
      currency: "USD",
      transaction: { id: "tran_1", amount_paid: 3480, tax_amount: 580, currency: "USD", status: "chargeback" },
    };
    expect(toCreemEvents(webhook("dispute.created", dispute), products)).toEqual([
      { type: "dispute.changed", dispute: { providerOrderId: "tran_1", status: "chargeback", amountCents: 2900, lost: true } },
    ]);
  });

  it("ignores events Scout doesn't use", () => {
    expect(toCreemEvents(webhook("credits.granted", {}), products)).toEqual([]);
  });
});

describe("isRenewal", () => {
  it("is a renewal only when the period starts over a day after the subscription", () => {
    expect(isRenewal("2026-12-25T09:00:00Z", Date.parse("2026-12-25T09:00:30Z"))).toBe(false);
    expect(isRenewal("2026-12-25T09:00:00Z", Date.parse("2027-01-25T09:00:00Z"))).toBe(true);
    expect(isRenewal(null, Date.parse("2027-01-25T09:00:00Z"))).toBe(false);
  });
});

describe("preTaxShare", () => {
  it("takes the pre tax part", () => {
    expect(preTaxShare(1740, { amount_paid: 3480, tax_amount: 580 })).toBe(1450);
    expect(preTaxShare(10, { amount_paid: 0, tax_amount: 0 })).toBe(0);
  });
});
