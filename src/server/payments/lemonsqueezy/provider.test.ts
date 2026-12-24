import { createHmac } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import { WebhookVerificationError } from "@/server/payments/types";

vi.mock("server-only", () => ({}));

const { createLemonSqueezyProvider, isValidLemonSqueezySignature } = await import("./provider");

const SECRET = "whsec-test";
const sign = (body: string, secret = SECRET) => createHmac("sha256", secret).update(body).digest("hex");
const provider = createLemonSqueezyProvider({
  apiKey: "key",
  storeId: "1",
  webhookSecret: SECRET,
  variants: { topup: "401" },
  testMode: true,
});

const body = JSON.stringify({
  meta: { event_name: "order_created", custom_data: { workspace_id: "ws_1", checkout_ref: "ref-1" } },
  data: {
    type: "orders",
    id: 9,
    attributes: {
      status: "paid",
      customer_id: 1,
      currency: "USD",
      subtotal: 1900,
      tax: 0,
      total: 1900,
      created_at: "2026-12-24T10:00:00Z",
      updated_at: "2026-12-24T10:00:00Z",
      first_order_item: { variant_id: 401 },
    },
  },
});

describe("Lemon Squeezy webhooks", () => {
  it("checks the hex HMAC-SHA256 of the raw body", () => {
    expect(isValidLemonSqueezySignature(body, sign(body), SECRET)).toBe(true);
    expect(isValidLemonSqueezySignature(body, sign(body, "other"), SECRET)).toBe(false);
    expect(isValidLemonSqueezySignature(body, "not-hex", SECRET)).toBe(false);
    expect(isValidLemonSqueezySignature(body, null, SECRET)).toBe(false);
  });

  it("parses a signed order into order.paid", async () => {
    const parsed = await provider.parseWebhook(body, new Headers({ "x-signature": sign(body) }));
    expect(parsed.type).toBe("order_created");
    expect(parsed.eventId).toBe("order_created:orders:9:2026-12-24T10:00:00Z");
    expect(parsed.event).toMatchObject({ type: "order.paid", order: { planId: "topup", providerCheckoutId: "ref-1" } });
  });

  it("refuses a wrong signature or a missing secret", async () => {
    await expect(provider.parseWebhook(body, new Headers({ "x-signature": sign("{}") }))).rejects.toBeInstanceOf(WebhookVerificationError);
    const unset = createLemonSqueezyProvider({ apiKey: "k", storeId: "1", webhookSecret: undefined, variants: {}, testMode: true });
    await expect(unset.parseWebhook(body, new Headers())).rejects.toBeInstanceOf(WebhookVerificationError);
  });
});
