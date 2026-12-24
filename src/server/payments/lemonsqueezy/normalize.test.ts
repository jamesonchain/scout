import { describe, expect, it } from "vitest";
import { lemonSqueezyEventId, lemonSqueezyWebhookSchema, preTaxShare, toLemonSqueezyEvent } from "./normalize";

const variants = { starter: "101", pro_monthly: "201", pro_yearly: "202", agency: "301", topup: "401" };
const custom = { workspace_id: "ws_1", user_id: "usr_1", plan_id: "starter", checkout_ref: "ref-1" };

const order = (attributes: Record<string, unknown> = {}) => ({
  status: "paid",
  customer_id: 77,
  currency: "USD",
  subtotal: 2900,
  tax: 580,
  total: 3480,
  refunded: false,
  refunded_amount: 0,
  created_at: "2026-12-24T10:00:00.000000Z",
  updated_at: "2026-12-24T10:00:01.000000Z",
  first_order_item: { variant_id: 101, product_id: 9 },
  ...attributes,
});

const webhook = (event: string, type: string, attributes: Record<string, unknown>, customData: object | null = custom) =>
  lemonSqueezyWebhookSchema.parse({
    meta: { event_name: event, custom_data: customData },
    data: { type, id: "5001", attributes },
  });

describe("toLemonSqueezyEvent", () => {
  it("turns a paid order into order.paid, before tax, with the workspace and checkout reference", () => {
    expect(toLemonSqueezyEvent(webhook("order_created", "orders", order()), variants)).toEqual({
      type: "order.paid",
      order: {
        providerOrderId: "5001",
        providerCheckoutId: "ref-1",
        providerCustomerId: "77",
        providerSubscriptionId: null,
        workspaceId: "ws_1",
        userId: "usr_1",
        planId: "starter",
        billingReason: "purchase",
        currency: "usd",
        amountCents: 2900,
        taxCents: 580,
        paidAt: new Date("2026-12-24T10:00:00.000Z"),
      },
    });
  });

  it("marks a Pro order as the start of a subscription", () => {
    const event = toLemonSqueezyEvent(webhook("order_created", "orders", order({ first_order_item: { variant_id: 202 } })), variants);
    expect(event).toMatchObject({ order: { planId: "pro_yearly", billingReason: "subscription_create" } });
  });

  it("ignores unpaid orders and variants Scout doesn't sell", () => {
    expect(toLemonSqueezyEvent(webhook("order_created", "orders", order({ status: "pending" })), variants)).toBeNull();
    expect(toLemonSqueezyEvent(webhook("order_created", "orders", order({ first_order_item: { variant_id: 999 } })), variants)).toBeNull();
  });

  it("turns a refund into the running pre tax refund total", () => {
    const event = toLemonSqueezyEvent(webhook("order_refunded", "orders", order({ status: "partial_refund", refunded_amount: 1740 })), variants);
    expect(event).toEqual({ type: "order.refunded", refund: { providerOrderId: "5001", refundedCents: 1450 } });
  });

  it("maps subscription statuses to Scout's", () => {
    const sub = (status: string) =>
      toLemonSqueezyEvent(
        webhook("subscription_updated", "subscriptions", {
          status,
          customer_id: 77,
          variant_id: 201,
          renews_at: "2027-01-24T10:00:00.000000Z",
          ends_at: status === "cancelled" || status === "expired" ? "2027-01-24T10:00:00.000000Z" : null,
        }),
        variants,
      );
    expect(sub("active")).toMatchObject({
      type: "subscription.changed",
      subscription: { providerSubscriptionId: "5001", planId: "pro_monthly", status: "active", cancelAtPeriodEnd: false, workspaceId: "ws_1" },
    });
    expect(sub("cancelled")).toMatchObject({ subscription: { status: "active", cancelAtPeriodEnd: true, currentPeriodEnd: new Date("2027-01-24T10:00:00.000Z") } });
    expect(sub("expired")).toMatchObject({ subscription: { status: "canceled", cancelAtPeriodEnd: false } });
    expect(sub("on_trial")).toMatchObject({ subscription: { status: "trialing" } });
    expect(sub("past_due")).toMatchObject({ subscription: { status: "past_due" } });
  });

  it("leaves renewals, disputes and other events for later", () => {
    expect(toLemonSqueezyEvent(webhook("subscription_payment_success", "subscription-invoices", {}), variants)).toBeNull();
    expect(toLemonSqueezyEvent(webhook("dispute_created", "orders", order()), variants)).toBeNull();
    expect(toLemonSqueezyEvent(webhook("customer_updated", "customers", {}, null), variants)).toBeNull();
  });
});

describe("lemonSqueezyEventId", () => {
  it("is stable for a retry and changes when the resource changes", () => {
    const first = webhook("order_refunded", "orders", order({ updated_at: "a" }));
    const again = webhook("order_refunded", "orders", order({ updated_at: "a" }));
    const later = webhook("order_refunded", "orders", order({ updated_at: "b" }));
    expect(lemonSqueezyEventId(first)).toBe(lemonSqueezyEventId(again));
    expect(lemonSqueezyEventId(first)).not.toBe(lemonSqueezyEventId(later));
  });
});

describe("preTaxShare", () => {
  it("takes the pre tax part of an amount", () => {
    expect(preTaxShare(3480, { total: 3480, tax: 580 })).toBe(2900);
    expect(preTaxShare(100, { total: 0, tax: 0 })).toBe(0);
  });
});
