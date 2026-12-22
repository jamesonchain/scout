import "server-only";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { deals } from "@/db/schema";
import type { DealUpdate } from "@/lib/pipeline/deal-schema";

/**
 * Saves a deal's details. A new next step date clears the sent reminder
 * so the new date gets its own reminder.
 */
export async function updateDeal(workspaceId: string, dealId: string, update: DealUpdate): Promise<boolean> {
  const current = await db.query.deals.findFirst({
    where: and(eq(deals.id, dealId), eq(deals.workspaceId, workspaceId)),
    columns: { nextStepAt: true },
  });
  if (!current) return false;

  const dateChanged = (current.nextStepAt?.getTime() ?? null) !== (update.nextStepAt?.getTime() ?? null);
  await db
    .update(deals)
    .set({
      title: update.title,
      valueCents: update.value,
      nextStep: update.nextStep,
      nextStepAt: update.nextStepAt,
      lostReason: update.lostReason,
      ...(dateChanged ? { reminderSentAt: null } : {}),
    })
    .where(and(eq(deals.id, dealId), eq(deals.workspaceId, workspaceId)));
  return true;
}

/** Takes a deal off the pipeline. Its proposals go with it. */
export async function removeDeal(workspaceId: string, dealId: string): Promise<boolean> {
  const removed = await db
    .delete(deals)
    .where(and(eq(deals.id, dealId), eq(deals.workspaceId, workspaceId)))
    .returning({ id: deals.id });
  return removed.length > 0;
}
