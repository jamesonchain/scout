import { describe, expect, it } from "vitest";
import { TEST_WEBHOOK_SECRET, signWebhook } from "@/test/sign-webhook";
import { WebhookVerificationError } from "@/server/payments/types";
import { createPolarProvider } from "./provider";

const provider = createPolarProvider({
  accessToken: "polar_oat_test",
  webhookSecret: TEST_WEBHOOK_SECRET,
  environment: "sandbox",
  products: { POLAR_PRODUCT_TOPUP: "prod_topup" },
});

const orderPaid = JSON.stringify({
  type: "order.paid",
  timestamp: "2026-12-22T10:00:00Z",
  data: {
    id: "order_1",
    created_at: "2026-12-22T10:00:00Z",
    modified_at: null,
    status: "paid",
    paid: true,
    subtotal_amount: 1900,
    discount_amount: 0,
    net_amount: 1900,
    tax_amount: 0,
    total_amount: 1900,
    applied_balance_amount: 0,
    due_amount: 0,
    refunded_amount: 0,
    refunded_tax_amount: 0,
    currency: "usd",
    billing_reason: "purchase",
    billing_name: null,
    billing_address: null,
    invoice_number: null,
    is_invoice_generated: false,
    receipt_number: null,
    units: null,
    customer_id: "cus_1",
    product_id: "prod_topup",
    discount_id: null,
    subscription_id: null,
    checkout_id: "chk_1",
    metadata: { workspace_id: "ws_1" },
    platform_fee_amount: 0,
    platform_fee_currency: null,
    customer: {
      id: "cus_1",
      created_at: "2026-12-22T10:00:00Z",
      modified_at: null,
      metadata: {},
      external_id: "ws_1",
      email: "erin@example.com",
      email_verified: true,
      type: "individual",
      name: null,
      billing_name: null,
      billing_address: null,
      tax_id: null,
      organization_id: "org_1",
      deleted_at: null,
      first_user_event_at: null,
      avatar_url: null,
    },
    product: null,
    discount: null,
    subscription: null,
    items: [],
    description: "Scout Top up",
    refundable_amount: 1900,
    refundable_tax_amount: 0,
  },
});

function headers(record: Record<string, string>) {
  return new Headers(record);
}

describe("polar provider webhooks", () => {
  it("accepts a correctly signed webhook", async () => {
    const signed = signWebhook(orderPaid, TEST_WEBHOOK_SECRET, { id: "msg_1" });
    const result = await provider.parseWebhook(orderPaid, headers(signed));
    expect(result.eventId).toBe("msg_1");
    expect(result.type).toBe("order.paid");
    expect(result.event).toMatchObject({ type: "order.paid", order: { planId: "topup", workspaceId: "ws_1" } });
  });

  it("rejects a tampered body", async () => {
    const signed = signWebhook(orderPaid, TEST_WEBHOOK_SECRET);
    const tampered = orderPaid.replace('"net_amount":1900', '"net_amount":1');
    await expect(provider.parseWebhook(tampered, headers(signed))).rejects.toBeInstanceOf(WebhookVerificationError);
  });

  it("rejects a webhook signed with another secret", async () => {
    const other = `whsec_${Buffer.from("someone-else").toString("base64")}`;
    await expect(provider.parseWebhook(orderPaid, headers(signWebhook(orderPaid, other)))).rejects.toBeInstanceOf(
      WebhookVerificationError,
    );
  });

  it("rejects a webhook without signature headers", async () => {
    await expect(provider.parseWebhook(orderPaid, new Headers())).rejects.toBeInstanceOf(WebhookVerificationError);
  });

  it("rejects everything while the secret is missing", async () => {
    const unset = createPolarProvider({ accessToken: "x", webhookSecret: undefined, environment: "sandbox", products: {} });
    const signed = signWebhook(orderPaid, TEST_WEBHOOK_SECRET);
    await expect(unset.parseWebhook(orderPaid, headers(signed))).rejects.toBeInstanceOf(WebhookVerificationError);
  });

  it("acknowledges signed events of types it does not model", async () => {
    const body = JSON.stringify({ type: "something.new", timestamp: "2026-12-22T10:00:00Z", data: {} });
    const result = await provider.parseWebhook(body, headers(signWebhook(body, TEST_WEBHOOK_SECRET)));
    expect(result.event).toBeNull();
  });

  it("does not acknowledge unsigned events of unknown types", async () => {
    const body = JSON.stringify({ type: "something.new", timestamp: "2026-12-22T10:00:00Z", data: {} });
    const other = `whsec_${Buffer.from("someone-else").toString("base64")}`;
    await expect(provider.parseWebhook(body, headers(signWebhook(body, other)))).rejects.toBeInstanceOf(
      WebhookVerificationError,
    );
  });
});
