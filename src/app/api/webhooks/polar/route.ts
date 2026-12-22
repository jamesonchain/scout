import * as Sentry from "@sentry/nextjs";
import { claimWebhookEvent, finishWebhookEvent } from "@/server/billing/webhook-events";
import { processBillingEvent } from "@/server/billing/process-event";
import { getPaymentProvider } from "@/server/payments";
import { WebhookVerificationError } from "@/server/payments/types";

const json = (body: Record<string, unknown>, status: number) => Response.json(body, { status });

/**
 * Polar webhooks. The signature is checked against the raw body before
 * anything else, every event is stored once by its webhook id, and a
 * delivery Scout already handled is acknowledged without acting again.
 * A failure answers 500 so Polar retries.
 */
export async function POST(request: Request) {
  const provider = getPaymentProvider();
  if (!provider) return json({ error: "Billing is not configured." }, 503);

  const body = await request.text();
  let parsed: Awaited<ReturnType<typeof provider.parseWebhook>>;
  try {
    parsed = await provider.parseWebhook(body, request.headers);
  } catch (error) {
    if (error instanceof WebhookVerificationError) return json({ error: "Invalid signature." }, 403);
    return json({ error: "Invalid payload." }, 400);
  }

  const claimed = await claimWebhookEvent({
    provider: provider.name,
    eventId: parsed.eventId,
    type: parsed.type,
    payload: parsed.payload,
  });
  if (claimed.duplicate) return json({ received: true, duplicate: true }, 200);

  if (!parsed.event) {
    await finishWebhookEvent(claimed.id, "ignored");
    return json({ received: true }, 202);
  }

  try {
    const result = await processBillingEvent(provider.name, parsed.event);
    await finishWebhookEvent(claimed.id, result.status, result.status === "ignored" ? result.reason : undefined);
    return json({ received: true }, 202);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await finishWebhookEvent(claimed.id, "failed", message);
    Sentry.captureException(error, { tags: { area: "billing_webhook", type: parsed.type } });
    return json({ error: "Processing failed." }, 500);
  }
}
