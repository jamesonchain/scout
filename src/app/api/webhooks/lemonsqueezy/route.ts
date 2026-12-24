import { handlePaymentWebhook } from "@/server/billing/payment-webhook";

/**
 * Lemon Squeezy webhooks, for when PAYMENTS_PROVIDER is "lemonsqueezy" and
 * its keys are wired; until then this answers 503. See handlePaymentWebhook.
 */
export async function POST(request: Request) {
  return handlePaymentWebhook(request, "lemonsqueezy");
}
