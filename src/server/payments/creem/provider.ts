import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { routes } from "@/config/routes";
import { creemWebhookSchema, toCreemEvents, type CreemProducts } from "@/server/payments/creem/normalize";
import { WebhookVerificationError, type PaymentProvider } from "@/server/payments/types";

export type CreemProviderConfig = {
  apiKey: string;
  webhookSecret: string | undefined;
  /** Each paid plan's Creem product id. */
  products: CreemProducts;
};

/** Live API, or Creem's test API for a test key (creem_test_…), which only ever runs locally. */
export function creemApiBase(apiKey: string): string {
  return apiKey.startsWith("creem_test_") ? "https://test-api.creem.io/v1" : "https://api.creem.io/v1";
}

/** True when the creem-signature header is the HMAC-SHA256 (hex) of the raw body with the webhook secret. */
export function isValidCreemSignature(body: string, signature: string | null, secret: string): boolean {
  if (!signature || !/^[0-9a-f]+$/i.test(signature)) return false;
  const expected = Buffer.from(createHmac("sha256", secret).update(body).digest("hex"), "hex");
  const given = Buffer.from(signature, "hex");
  return expected.length === given.length && timingSafeEqual(expected, given);
}

/**
 * Where Creem sends the buyer after paying: the app's /app/billing, which
 * opens the billing page. Creem adds checkout_id (and order, customer and
 * subscription ids) itself, so Scout's own placeholder is dropped.
 */
export function creemSuccessUrl(successUrl: string): string {
  const url = new URL(successUrl);
  url.pathname = routes.appBilling;
  url.searchParams.delete("checkout_id");
  return url.toString();
}

/** Creem, the merchant of record, behind Scout's PaymentProvider interface. */
export function createCreemProvider(config: CreemProviderConfig): PaymentProvider {
  const base = creemApiBase(config.apiKey);

  const request = async <T>(path: string, init?: RequestInit): Promise<T> => {
    const response = await fetch(`${base}${path}`, {
      ...init,
      headers: { "x-api-key": config.apiKey, "content-type": "application/json", accept: "application/json" },
      signal: AbortSignal.timeout(20_000),
    });
    if (!response.ok) {
      // Creem's error body explains the problem and never echoes the key.
      const detail = (await response.text().catch(() => "")).slice(0, 300);
      throw new Error(`Creem ${init?.method ?? "GET"} ${path} answered ${response.status}: ${detail}`);
    }
    return (await response.json()) as T;
  };

  return {
    name: "creem",

    async createCheckout(input) {
      const productId = config.products[input.planId];
      if (!productId) throw new Error(`No Creem product is set for the ${input.planId} plan.`);
      const checkout = await request<{ id: string; checkout_url?: string }>("/checkouts", {
        method: "POST",
        body: JSON.stringify({
          product_id: productId,
          units: 1,
          request_id: `${input.workspaceId}:${input.planId}:${Date.now()}`,
          customer: { email: input.customerEmail },
          success_url: creemSuccessUrl(input.successUrl),
          metadata: { workspace_id: input.workspaceId, user_id: input.userId, plan_id: input.planId },
        }),
      });
      if (!checkout.checkout_url) throw new Error("Creem returned a checkout without a URL.");
      return { id: checkout.id, url: checkout.checkout_url };
    },

    async createPortalUrl({ customerId }) {
      if (!customerId) throw new Error("This workspace has no Creem customer yet.");
      const { customer_portal_link: link } = await request<{ customer_portal_link?: string }>("/customers/billing", {
        method: "POST",
        body: JSON.stringify({ customer_id: customerId }),
      });
      if (!link) throw new Error("Creem returned no customer portal link.");
      return link;
    },

    async getInvoiceUrl() {
      // Creem emails each receipt and lists invoices in its customer portal;
      // its API has no per order invoice link.
      return null;
    },

    async refundOrder(providerOrderId) {
      const refund = await request<{ status?: string }>("/refunds", {
        method: "POST",
        body: JSON.stringify({ transaction_id: providerOrderId }),
      });
      return { status: refund.status ?? "pending" };
    },

    async parseWebhook(body, headers) {
      if (!config.webhookSecret) throw new WebhookVerificationError("CREEM_WEBHOOK_SECRET is not set.");
      if (!isValidCreemSignature(body, headers.get("creem-signature"), config.webhookSecret)) {
        throw new WebhookVerificationError("The Creem signature does not match.");
      }
      const payload = creemWebhookSchema.parse(JSON.parse(body));
      const events = toCreemEvents(payload, config.products);
      return { eventId: payload.id, type: payload.eventType, payload, event: events[0] ?? null, events };
    },
  };
}
