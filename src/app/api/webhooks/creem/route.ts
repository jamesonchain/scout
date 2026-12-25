import { handlePaymentWebhook } from "@/server/billing/payment-webhook";

/**
 * Creem webhooks (signed with creem-signature): paid checkouts, subscription
 * payments and changes, refunds and disputes. See handlePaymentWebhook.
 */
export async function POST(request: Request) {
  return handlePaymentWebhook(request, "creem");
}
