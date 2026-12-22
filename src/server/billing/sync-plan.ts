import "server-only";
import { eq } from "drizzle-orm";
import type { Transaction } from "@/db";
import { orders } from "@/db/schema/orders";
import { reports } from "@/db/schema/reports";
import { workspaces } from "@/db/schema/workspaces";
import { resolvePlan } from "@/lib/billing/resolve-plan";

/**
 * Recomputes a workspace's plan from its subscription and orders, and saves
 * it when it changed. An order lost to a chargeback no longer counts. Returns
 * the plan, null meaning the free trial.
 */
export async function syncWorkspacePlan(tx: Transaction, workspaceId: string) {
  const [workspace] = await tx
    .select({
      planId: workspaces.planId,
      subscriptionPlanId: workspaces.subscriptionPlanId,
      subscriptionStatus: workspaces.subscriptionStatus,
    })
    .from(workspaces)
    .where(eq(workspaces.id, workspaceId));
  if (!workspace) return null;

  const rows = await tx
    .select({ planId: orders.planId, status: orders.status, chargebackCents: orders.chargebackCents })
    .from(orders)
    .where(eq(orders.workspaceId, workspaceId));

  const planId = resolvePlan({
    subscription: workspace.subscriptionPlanId
      ? { planId: workspace.subscriptionPlanId, status: workspace.subscriptionStatus }
      : null,
    orders: rows.map((row) => ({ planId: row.planId, status: row.chargebackCents > 0 ? "refunded" : row.status })),
  });

  if (planId !== workspace.planId) {
    await tx.update(workspaces).set({ planId }).where(eq(workspaces.id, workspaceId));
    // Stored PDFs carry the old branding (watermark, white label); render them again.
    await tx.update(reports).set({ pdfKey: null }).where(eq(reports.workspaceId, workspaceId));
  }
  return planId;
}
