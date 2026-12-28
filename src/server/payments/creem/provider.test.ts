import { createHmac } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { WebhookVerificationError } from "@/server/payments/types";

vi.mock("server-only", () => ({}));

const { createCreemProvider, creemApiBase, creemSuccessUrl, isValidCreemSignature } = await import("./provider");

const SECRET = "whsec_test";
const sign = (body: string, secret = SECRET) => createHmac("sha256", secret).update(body).digest("hex");
const provider = createCreemProvider({ apiKey: "creem_live_key", webhookSecret: SECRET, products: { topup: "prod_topup" } });

const body = JSON.stringify({
  id: "evt_9",
  eventType: "checkout.completed",
  created_at: 1_766_000_000_000,
  object: {
    id: "ch_9",
    product: { id: "prod_topup" },
    customer: { id: "cust_9" },
    metadata: { workspace_id: "ws_9" },
    order: { id: "ord_9", status: "paid", currency: "USD", amount_paid: 1900, tax_amount: 0, transaction: "tran_9" },
  },
});

afterEach(() => vi.unstubAllGlobals());

describe("Creem webhooks", () => {
  it("checks the hex HMAC-SHA256 of the raw body", () => {
    expect(isValidCreemSignature(body, sign(body), SECRET)).toBe(true);
    expect(isValidCreemSignature(body, sign(body, "other"), SECRET)).toBe(false);
    expect(isValidCreemSignature(body, "zz", SECRET)).toBe(false);
    expect(isValidCreemSignature(body, null, SECRET)).toBe(false);
  });

  it("parses a signed paid checkout, keyed by the event id", async () => {
    const parsed = await provider.parseWebhook(body, new Headers({ "creem-signature": sign(body) }));
    expect(parsed).toMatchObject({ eventId: "evt_9", type: "checkout.completed" });
    expect(parsed.events).toHaveLength(1);
    expect(parsed.event).toMatchObject({ type: "order.paid", order: { providerOrderId: "tran_9", planId: "topup", workspaceId: "ws_9" } });
  });

  it("refuses a wrong signature or a missing secret", async () => {
    await expect(provider.parseWebhook(body, new Headers({ "creem-signature": sign("{}") }))).rejects.toBeInstanceOf(WebhookVerificationError);
    const unset = createCreemProvider({ apiKey: "k", webhookSecret: undefined, products: {} });
    await expect(unset.parseWebhook(body, new Headers())).rejects.toBeInstanceOf(WebhookVerificationError);
  });
});

describe("Creem API calls", () => {
  it("uses the live API, and the test API only for test keys", () => {
    expect(creemApiBase("creem_abc")).toBe("https://api.creem.io/v1");
    expect(creemApiBase("creem_test_abc")).toBe("https://test-api.creem.io/v1");
  });

  it("returns buyers to /app/billing and lets Creem add the checkout id", () => {
    expect(creemSuccessUrl("https://tryscout.website/settings/billing?checkout_id={CHECKOUT_ID}")).toBe("https://tryscout.website/app/billing");
  });

  it("creates a checkout with the product, the buyer's email and the workspace in metadata", async () => {
    const fetchMock = vi.fn(async () => Response.json({ id: "ch_1", checkout_url: "https://checkout.creem.io/ch_1" }));
    vi.stubGlobal("fetch", fetchMock);
    const result = await provider.createCheckout({
      planId: "topup",
      workspaceId: "ws_1",
      userId: "usr_1",
      customerEmail: "buyer@example.com",
      customerName: null,
      successUrl: "https://tryscout.website/settings/billing?checkout_id={CHECKOUT_ID}",
      returnUrl: "https://tryscout.website/settings/billing?checkout=cancelled",
    });
    expect(result).toEqual({ id: "ch_1", url: "https://checkout.creem.io/ch_1" });
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.creem.io/v1/checkouts");
    expect((init.headers as Record<string, string>)["x-api-key"]).toBe("creem_live_key");
    expect(JSON.parse(init.body as string)).toMatchObject({
      product_id: "prod_topup",
      customer: { email: "buyer@example.com" },
      success_url: "https://tryscout.website/app/billing",
      metadata: { workspace_id: "ws_1", user_id: "usr_1", plan_id: "topup" },
    });
  });

  it("prefills a discount code only when checkout is given one", async () => {
    const fetchMock = vi.fn(async () => Response.json({ id: "ch_2", checkout_url: "https://checkout.creem.io/ch_2" }));
    vi.stubGlobal("fetch", fetchMock);
    const input = {
      planId: "topup" as const,
      workspaceId: "ws_1",
      userId: "usr_1",
      customerEmail: "buyer@example.com",
      customerName: null,
      successUrl: "https://tryscout.website/settings/billing",
      returnUrl: "https://tryscout.website/settings/billing?checkout=cancelled",
    };
    await provider.createCheckout({ ...input, discountCode: "LAUNCH10" });
    await provider.createCheckout(input);
    const bodies = (fetchMock.mock.calls as unknown as [string, RequestInit][]).map(([, init]) => JSON.parse(init.body as string));
    expect(bodies[0].discount_code).toBe("LAUNCH10");
    expect(bodies[1]).not.toHaveProperty("discount_code");
  });

  it("opens the customer portal for the saved customer and refunds by transaction", async () => {
    const fetchMock = vi.fn(async (url: string) =>
      url.endsWith("/customers/billing")
        ? Response.json({ customer_portal_link: "https://creem.io/portal/x" })
        : Response.json({ status: "succeeded", transaction_id: "tran_1" }),
    );
    vi.stubGlobal("fetch", fetchMock);
    await expect(provider.createPortalUrl({ workspaceId: "ws_1", returnUrl: "x", customerId: "cust_1" })).resolves.toBe("https://creem.io/portal/x");
    await expect(provider.refundOrder!("tran_1")).resolves.toEqual({ status: "succeeded" });
    expect(JSON.parse((fetchMock.mock.calls[1] as unknown as [string, RequestInit])[1].body as string)).toEqual({ transaction_id: "tran_1" });
    await expect(provider.createPortalUrl({ workspaceId: "ws_1", returnUrl: "x" })).rejects.toThrow(/no Creem customer/);
  });

  it("explains a failed API call without the key", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response('{"message":"Product not found"}', { status: 404 })));
    await expect(provider.refundOrder!("tran_x")).rejects.toThrow(/answered 404: .*Product not found/);
  });
});
