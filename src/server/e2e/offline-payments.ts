import "server-only";
import { randomUUID } from "node:crypto";
import type { PaymentProvider } from "@/server/payments/types";

/** Turns an absolute app URL into a path, so it works on whatever port the e2e server uses. */
const appPath = (url: string) => {
  const parsed = new URL(url);
  return `${parsed.pathname}${parsed.search}`;
};

/**
 * Wraps the real payment provider for the offline e2e server. Checkout goes
 * straight to the return page, the way the provider's success redirect
 * does, without calling the provider. Webhooks still go through the real
 * signature check, so tests pay by sending signed webhooks.
 */
export function offlinePayments(provider: PaymentProvider): PaymentProvider {
  return {
    name: provider.name,
    async createCheckout(input) {
      const id = `e2e_checkout_${randomUUID()}`;
      return { id, url: appPath(input.successUrl.replace("{CHECKOUT_ID}", id)) };
    },
    async createPortalUrl(input) {
      return appPath(input.returnUrl);
    },
    async getInvoiceUrl() {
      return null;
    },
    parseWebhook: (body, headers) => provider.parseWebhook(body, headers),
  };
}
