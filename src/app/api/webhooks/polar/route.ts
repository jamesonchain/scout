import { handlePaymentWebhook } from "@/server/billing/payment-webhook";

/** Polar webhooks; see handlePaymentWebhook. */
export async function POST(request: Request) {
  return handlePaymentWebhook(request, "polar");
}
