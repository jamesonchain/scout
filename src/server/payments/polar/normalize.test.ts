import type { webhooks } from "@polar-sh/sdk/2026-10";
import { describe, expect, it } from "vitest";
import { toBillingEvent } from "./normalize";

const products = {
  POLAR_PRODUCT_STARTER: "prod_starter",
  POLAR_PRODUCT_PRO_MONTHLY: "prod_pro_m",
  POLAR_PRODUCT_PRO_YEARLY: "prod_pro_y",
  POLAR_PRODUCT_AGENCY: "prod_agency",
  POLAR_PRODUCT_TOPUP: "prod_topup",
};

const TIMESTAMP = "2026-12-22T10:00:00Z";

function payload(type: string, data: Record<string, unknown>) {
  return { type, timestamp: TIMESTAMP, api_version: "2026-10", data } as unknown as webhooks.WebhookPayload;
}

const order = {
  id: "order_1",
  checkout_id: "chk_1",
  customer_id: "cus_1",
  subscription_id: null,
  product_id: "prod_starter",
  billing_reason: "purchase",
  currency: "usd",
  net_amount: 2900,
  tax_amount: 232,
  refunded_amount: 0,
  metadata: { workspace_id: "ws_meta", user_id: "usr_1" },
  customer: { external_id: "ws_1" },
};

const subscription = {
  id: "sub_1",
  customer_id: "cus_1",
  product_id: "prod_pro_m",
  status: "active",
  current_period_end: "2027-01-22T10:00:00Z",
  cancel_at_period_end: false,
  metadata: {},
  customer: { external_id: "ws_1" },
};

describe("toBillingEvent", () => {
  it("turns a paid order into order.paid", () => {
    expect(toBillingEvent(payload("order.paid", order), products)).toEqual({
      type: "order.paid",
      order: {
        providerOrderId: "order_1",
        providerCheckoutId: "chk_1",
        providerCustomerId: "cus_1",
        providerSubscriptionId: null,
        workspaceId: "ws_1",
        userId: "usr_1",
        planId: "starter",
        billingReason: "purchase",
        currency: "usd",
        amountCents: 2900,
        taxCents: 232,
        paidAt: new Date(TIMESTAMP),
      },
    });
  });

  it("falls back to checkout metadata for the workspace", () => {
    const event = toBillingEvent(payload("order.paid", { ...order, customer: { external_id: null } }), products);
    expect(event?.type === "order.paid" && event.order.workspaceId).toBe("ws_meta");
  });

  it("ignores orders for products Scout does not sell", () => {
    expect(toBillingEvent(payload("order.paid", { ...order, product_id: "prod_other" }), products)).toBeNull();
  });

  it("turns a refund into order.refunded with the running total", () => {
    expect(toBillingEvent(payload("order.refunded", { ...order, refunded_amount: 1450 }), products)).toEqual({
      type: "order.refunded",
      refund: { providerOrderId: "order_1", refundedCents: 1450 },
    });
  });

  it("turns every subscription lifecycle event into subscription.changed", () => {
    for (const type of ["subscription.created", "subscription.active", "subscription.canceled", "subscription.revoked"]) {
      expect(toBillingEvent(payload(type, subscription), products)).toEqual({
        type: "subscription.changed",
        subscription: {
          providerSubscriptionId: "sub_1",
          providerCustomerId: "cus_1",
          workspaceId: "ws_1",
          planId: "pro_monthly",
          status: "active",
          currentPeriodEnd: new Date("2027-01-22T10:00:00Z"),
          cancelAtPeriodEnd: false,
        },
      });
    }
  });

  it("turns disputes into dispute.changed and flags lost ones", () => {
    const dispute = { order_id: "order_1", status: "needs_response", amount: 2900 };
    expect(toBillingEvent(payload("dispute.created", dispute), products)).toEqual({
      type: "dispute.changed",
      dispute: { providerOrderId: "order_1", status: "needs_response", amountCents: 2900, lost: false },
    });
    const lost = toBillingEvent(payload("dispute.updated", { ...dispute, status: "lost" }), products);
    expect(lost?.type === "dispute.changed" && lost.dispute.lost).toBe(true);
  });

  it("ignores events Scout does not act on", () => {
    expect(toBillingEvent(payload("order.created", order), products)).toBeNull();
    expect(toBillingEvent(payload("customer.updated", {}), products)).toBeNull();
  });
});
