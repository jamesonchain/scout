import "server-only";
import * as Sentry from "@sentry/nextjs";
import { claimWebhookEvent, finishWebhookEvent } from "@/server/billing/webhook-events";
import { processBillingEvent } from "@/server/billing/process-event";
import { getPaymentProvider, type PaymentsProviderName } from "@/server/payments";
import { WebhookVerificationError } from "@/server/payments/types";

const json = (body: Record<string, unknown>, status: number) => Response.json(body, { status });

/**
 * A payment provider's webhooks, at that provider's own URL. Answers 503
 * unless `name` is the provider running billing (PAYMENTS_PROVIDER), so a
 * provider Scout has left can't change anything. The signature is checked
 * against the raw body before anything else, every event is stored once by
 * its id, and a delivery Scout already handled is acknowledged without
 * acting again. A failure answers 500 so the provider retries.
 */
export async function handlePaymentWebhook(request: Request, name: PaymentsProviderName): Promise<Response> {
  const provider = getPaymentProvider();
  if (!provider || provider.name !== name) return json({ error: "Billing is not configured." }, 503);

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

  const events = parsed.events ?? (parsed.event ? [parsed.event] : []);
  if (events.length === 0) {
    await finishWebhookEvent(claimed.id, "ignored");
    return json({ received: true }, 202);
  }

  try {
    // Every handler is idempotent, so a retry after a partial failure is safe.
    const results = [];
    for (const event of events) results.push(await processBillingEvent(provider.name, event));
    const ignored = results.flatMap((r) => (r.status === "ignored" ? [r.reason] : []));
    const status = ignored.length === results.length ? "ignored" : "processed";
    await finishWebhookEvent(claimed.id, status, status === "ignored" ? ignored.join(" ") : undefined);
    return json({ received: true }, 202);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await finishWebhookEvent(claimed.id, "failed", message);
    Sentry.captureException(error, { tags: { area: "billing_webhook", type: parsed.type } });
    return json({ error: "Processing failed." }, 500);
  }
}
