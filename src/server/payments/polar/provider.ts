import "server-only";
import { createPolar, webhooks } from "@polar-sh/sdk/2026-10";
import { productIdsByPlan } from "@/lib/billing/product-plans";
import { isRejectedEmailError } from "@/server/payments/polar/errors";
import { toBillingEvent } from "@/server/payments/polar/normalize";
import { WebhookVerificationError, type PaymentProvider } from "@/server/payments/types";

type ProductEnv = Parameters<typeof productIdsByPlan>[0];

export type PolarProviderConfig = {
  accessToken: string;
  webhookSecret: string | undefined;
  environment: "sandbox" | "production";
  products: ProductEnv;
};

const WEBHOOK_HEADERS = ["webhook-id", "webhook-timestamp", "webhook-signature"] as const;

/** Polar, the merchant of record, behind Scout's PaymentProvider interface. */
export function createPolarProvider(config: PolarProviderConfig): PaymentProvider {
  // Scout does not send usage events, so the event queue stays off.
  const polar = createPolar({
    accessToken: config.accessToken,
    environment: config.environment,
    eventQueue: null,
    timeout: 20,
  });

  return {
    name: "polar",

    async createCheckout(input) {
      const productId = productIdsByPlan(config.products)[input.planId];
      if (!productId) throw new Error(`No Polar product is set for the ${input.planId} plan.`);
      const body = {
        products: [productId],
        external_customer_id: input.workspaceId,
        customer_name: input.customerName,
        metadata: { workspace_id: input.workspaceId, user_id: input.userId, plan_id: input.planId },
        success_url: input.successUrl,
        return_url: input.returnUrl,
      };
      let checkout;
      try {
        checkout = await polar.checkouts.create({ ...body, customer_email: input.customerEmail });
      } catch (error) {
        // Polar refuses some sign in emails; let the buyer type one on the checkout page instead.
        if (!isRejectedEmailError(error)) throw error;
        checkout = await polar.checkouts.create(body);
      }
      return { id: checkout.id, url: checkout.url };
    },

    async createPortalUrl({ workspaceId, returnUrl }) {
      const session = await polar.customerSessions.create({
        external_customer_id: workspaceId,
        return_url: returnUrl,
      });
      return session.customer_portal_url;
    },

    async getInvoiceUrl(providerOrderId) {
      try {
        return (await polar.orders.invoice(providerOrderId)).url;
      } catch {
        // Polar only makes an invoice once asked. Ask now, so the next click
        // gets it, and hand out the receipt in the meantime.
        await polar.orders.generateInvoice(providerOrderId).catch(() => undefined);
      }
      try {
        return (await polar.orders.receipt(providerOrderId)).url;
      } catch {
        return null;
      }
    },

    async parseWebhook(body, headers) {
      if (!config.webhookSecret) throw new WebhookVerificationError("POLAR_WEBHOOK_SECRET is not set.");
      const signed = Object.fromEntries(WEBHOOK_HEADERS.map((name) => [name, headers.get(name) ?? ""]));
      const eventId = signed["webhook-id"];
      try {
        const payload = await webhooks.validateEvent(body, signed, config.webhookSecret);
        return { eventId, type: payload.type, payload, event: toBillingEvent(payload, config.products) };
      } catch (error) {
        if (error instanceof webhooks.PolarWebhookUnknownTypeError) {
          // Signed, but a type this API version does not model: nothing to do.
          return { eventId, type: error.eventType ?? "unknown", payload: JSON.parse(body) as unknown, event: null };
        }
        if (error instanceof webhooks.PolarWebhookError) throw new WebhookVerificationError(error.message);
        throw error;
      }
    },
  };
}
