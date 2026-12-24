import "server-only";
import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import {
  lemonSqueezyEventId,
  lemonSqueezyWebhookSchema,
  toLemonSqueezyEvent,
  type LemonSqueezyVariants,
} from "@/server/payments/lemonsqueezy/normalize";
import { WebhookVerificationError, type PaymentProvider } from "@/server/payments/types";

const API = "https://api.lemonsqueezy.com/v1";

export type LemonSqueezyProviderConfig = {
  apiKey: string;
  storeId: string;
  webhookSecret: string | undefined;
  /** Each paid plan's variant id. */
  variants: LemonSqueezyVariants;
  /** Test mode checkouts, like Polar's sandbox. */
  testMode: boolean;
};

/** True when the X-Signature header is the HMAC-SHA256 (hex) of the raw body with the signing secret. */
export function isValidLemonSqueezySignature(body: string, signature: string | null, secret: string): boolean {
  if (!signature || !/^[0-9a-f]+$/i.test(signature)) return false;
  const expected = Buffer.from(createHmac("sha256", secret).update(body).digest("hex"), "hex");
  const given = Buffer.from(signature, "hex");
  return expected.length === given.length && timingSafeEqual(expected, given);
}

/**
 * Lemon Squeezy behind Scout's PaymentProvider interface: a stand by in
 * case Scout has to leave Polar. Not connected yet: no keys are set, so
 * getPaymentProvider never returns it. Checkout, invoices and webhooks
 * (orders, refunds, subscriptions) follow Lemon Squeezy's API docs but have
 * not run against a real store. Before switching, also handle renewals
 * (see toLemonSqueezyEvent) and the customer portal.
 */
export function createLemonSqueezyProvider(config: LemonSqueezyProviderConfig): PaymentProvider {
  const request = async (path: string, init?: RequestInit) => {
    const response = await fetch(`${API}${path}`, {
      ...init,
      headers: {
        accept: "application/vnd.api+json",
        "content-type": "application/vnd.api+json",
        authorization: `Bearer ${config.apiKey}`,
      },
      signal: AbortSignal.timeout(20_000),
    });
    if (!response.ok) throw new Error(`Lemon Squeezy ${init?.method ?? "GET"} ${path} answered ${response.status}.`);
    return (await response.json()) as { data: { id: string; attributes: Record<string, unknown> } };
  };

  return {
    name: "lemonsqueezy",

    async createCheckout(input) {
      const variantId = config.variants[input.planId];
      if (!variantId) throw new Error(`No Lemon Squeezy variant is set for the ${input.planId} plan.`);
      // Lemon Squeezy has no {CHECKOUT_ID} placeholder, so Scout makes its own
      // reference, puts it in the return URL and the custom data, and the
      // paid order carries it back for the billing page to wait on.
      const ref = randomUUID();
      const { data } = await request("/checkouts", {
        method: "POST",
        body: JSON.stringify({
          data: {
            type: "checkouts",
            attributes: {
              checkout_data: {
                email: input.customerEmail,
                ...(input.customerName ? { name: input.customerName } : {}),
                custom: { workspace_id: input.workspaceId, user_id: input.userId, plan_id: input.planId, checkout_ref: ref },
              },
              product_options: { redirect_url: input.successUrl.replace("{CHECKOUT_ID}", ref) },
              test_mode: config.testMode,
            },
            relationships: {
              store: { data: { type: "stores", id: config.storeId } },
              variant: { data: { type: "variants", id: variantId } },
            },
          },
        }),
      });
      const url = data.attributes.url;
      if (typeof url !== "string") throw new Error("Lemon Squeezy returned a checkout without a URL.");
      return { id: ref, url };
    },

    async createPortalUrl() {
      // The portal link lives on each subscription (urls.customer_portal) and
      // expires after 6 hours, so this needs the workspace's subscription id.
      throw new Error("The Lemon Squeezy customer portal is not connected yet.");
    },

    async getInvoiceUrl(providerOrderId) {
      try {
        const { data } = await request(`/orders/${encodeURIComponent(providerOrderId)}`);
        const urls = data.attributes.urls as { receipt?: unknown } | undefined;
        return typeof urls?.receipt === "string" ? urls.receipt : null;
      } catch {
        return null;
      }
    },

    async parseWebhook(body, headers) {
      if (!config.webhookSecret) throw new WebhookVerificationError("The Lemon Squeezy signing secret is not set.");
      if (!isValidLemonSqueezySignature(body, headers.get("x-signature"), config.webhookSecret)) {
        throw new WebhookVerificationError("The Lemon Squeezy signature does not match.");
      }
      const payload = lemonSqueezyWebhookSchema.parse(JSON.parse(body));
      return {
        eventId: lemonSqueezyEventId(payload),
        type: payload.meta.event_name,
        payload,
        event: toLemonSqueezyEvent(payload, config.variants),
      };
    },
  };
}
