import "server-only";
import { eq, or } from "drizzle-orm";
import { db } from "@/db";
import { workspaces } from "@/db/schema/workspaces";
import { ACTIVE_SUBSCRIPTION_STATUSES } from "@/lib/billing/resolve-plan";
import { writeAudit } from "@/server/audit/log";
import type { HandlerResult } from "@/server/billing/order-paid";
import { syncWorkspacePlan } from "@/server/billing/sync-plan";
import type { SubscriptionState } from "@/server/payments/types";

const isActive = (status: string | null) => (ACTIVE_SUBSCRIPTION_STATUSES as readonly (string | null)[]).includes(status);

/**
 * Mirrors a subscription's status, renewal date and cancellation onto the
 * workspace, then updates the plan: Pro features stay while the subscription
 * is active and end when it is canceled for good or revoked.
 */
export async function handleSubscriptionChanged(subscription: SubscriptionState): Promise<HandlerResult> {
  return db.transaction(async (tx) => {
    const [workspace] = await tx
      .select({ id: workspaces.id, subscriptionId: workspaces.subscriptionId, status: workspaces.subscriptionStatus })
      .from(workspaces)
      .where(
        subscription.workspaceId
          ? eq(workspaces.id, subscription.workspaceId)
          : or(
              eq(workspaces.subscriptionId, subscription.providerSubscriptionId),
              eq(workspaces.billingCustomerId, subscription.providerCustomerId),
            ),
      )
      .limit(1);
    if (!workspace) return { status: "ignored" as const, reason: "No workspace for this subscription." };

    // An old subscription ending must not wipe out a newer active one.
    const replacesActive =
      workspace.subscriptionId !== null &&
      workspace.subscriptionId !== subscription.providerSubscriptionId &&
      isActive(workspace.status);
    if (replacesActive && !isActive(subscription.status)) {
      return { status: "ignored" as const, reason: "An older subscription changed." };
    }

    await tx
      .update(workspaces)
      .set({
        billingCustomerId: subscription.providerCustomerId,
        subscriptionId: subscription.providerSubscriptionId,
        subscriptionPlanId: subscription.planId,
        subscriptionStatus: subscription.status,
        subscriptionCancelAtPeriodEnd: subscription.cancelAtPeriodEnd,
        planRenewsAt: subscription.currentPeriodEnd,
      })
      .where(eq(workspaces.id, workspace.id));
    const planId = await syncWorkspacePlan(tx, workspace.id);

    await writeAudit(
      {
        action: "billing.subscription_changed",
        workspaceId: workspace.id,
        actorType: "webhook",
        targetType: "subscription",
        targetId: subscription.providerSubscriptionId,
        metadata: { status: subscription.status, cancelAtPeriodEnd: subscription.cancelAtPeriodEnd, planId },
      },
      tx,
    );
    return { status: "processed" as const };
  });
}
