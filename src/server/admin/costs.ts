import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { manualCosts } from "@/db/schema/manual-costs";
import type { ManualCostInput } from "@/lib/validation/manual-cost";
import { writeAudit } from "@/server/audit/log";

/** Records a cost paid outside the app, and who entered it. */
export async function addManualCost(input: ManualCostInput, actorId: string) {
  return db.transaction(async (tx) => {
    const [cost] = await tx
      .insert(manualCosts)
      .values({
        incurredOn: input.incurredOn,
        category: input.category,
        description: input.description,
        amountCents: input.amount,
        createdBy: actorId,
      })
      .returning({ id: manualCosts.id });
    if (!cost) throw new Error("Cost insert returned no row");
    await writeAudit(
      {
        action: "admin.cost_added",
        actorId,
        actorType: "admin",
        targetType: "manual_cost",
        targetId: cost.id,
        metadata: { category: input.category, amountCents: input.amount, incurredOn: input.incurredOn },
      },
      tx,
    );
    return cost;
  });
}

/** Deletes a cost entered by hand. True when one was removed. */
export async function deleteManualCost(id: string, actorId: string): Promise<boolean> {
  return db.transaction(async (tx) => {
    const [removed] = await tx.delete(manualCosts).where(eq(manualCosts.id, id)).returning();
    if (!removed) return false;
    await writeAudit(
      {
        action: "admin.cost_deleted",
        actorId,
        actorType: "admin",
        targetType: "manual_cost",
        targetId: id,
        metadata: { category: removed.category, amountCents: removed.amountCents, incurredOn: removed.incurredOn },
      },
      tx,
    );
    return true;
  });
}
