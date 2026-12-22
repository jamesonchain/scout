import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { webhookEvents } from "@/db/schema/webhook-events";

export type ClaimedWebhook = { id: string; duplicate: boolean };

/**
 * Stores a verified webhook before acting on it. A delivery Scout already
 * processed or ignored comes back as a duplicate, so retries never act twice;
 * one that failed before is handed back to be tried again.
 */
export async function claimWebhookEvent(input: {
  provider: string;
  eventId: string;
  type: string;
  payload: unknown;
}): Promise<ClaimedWebhook> {
  const [inserted] = await db
    .insert(webhookEvents)
    .values({ provider: input.provider, eventId: input.eventId, type: input.type, payload: input.payload, attempts: 1 })
    .onConflictDoNothing({ target: [webhookEvents.provider, webhookEvents.eventId] })
    .returning({ id: webhookEvents.id });
  if (inserted) return { id: inserted.id, duplicate: false };

  const [existing] = await db
    .update(webhookEvents)
    .set({ attempts: sql`${webhookEvents.attempts} + 1` })
    .where(and(eq(webhookEvents.provider, input.provider), eq(webhookEvents.eventId, input.eventId)))
    .returning({ id: webhookEvents.id, status: webhookEvents.status });
  if (!existing) throw new Error(`Webhook ${input.eventId} vanished while being claimed.`);
  return { id: existing.id, duplicate: existing.status === "processed" || existing.status === "ignored" };
}

/** Records how a stored webhook ended. */
export async function finishWebhookEvent(id: string, status: "processed" | "ignored" | "failed", error?: string) {
  await db
    .update(webhookEvents)
    .set({ status, error: error ?? null, processedAt: status === "failed" ? null : new Date() })
    .where(eq(webhookEvents.id, id));
}
