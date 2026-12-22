import "server-only";
import { and, desc, eq, inArray, isNotNull } from "drizzle-orm";
import { db } from "@/db";
import { orders } from "@/db/schema/orders";
import { workspaces } from "@/db/schema/workspaces";
import { getPlan } from "@/config/plans";
import { ACTIVE_SUBSCRIPTION_STATUSES } from "@/lib/billing/resolve-plan";
import { yearlyMonthsDue } from "@/lib/billing/yearly-grants";
import { grantCredits } from "@/server/credits/ledger";

/**
 * Pro yearly includes 400 leads every month, but Polar charges once a year.
 * Grants each month that has come due in the current yearly cycle, counted
 * from that year's payment. Each grant has a key per order and month, so
 * running this often, or after a missed day, never grants twice.
 */
export async function grantYearlyMonthlyCredits(now: Date = new Date()) {
  const plan = getPlan("pro_yearly");
  const subscribed = await db
    .select({ workspaceId: workspaces.id, subscriptionId: workspaces.subscriptionId })
    .from(workspaces)
    .where(
      and(
        eq(workspaces.subscriptionPlanId, "pro_yearly"),
        inArray(workspaces.subscriptionStatus, [...ACTIVE_SUBSCRIPTION_STATUSES]),
        isNotNull(workspaces.subscriptionId),
      ),
    );

  let granted = 0;
  for (const { workspaceId, subscriptionId } of subscribed) {
    if (!subscriptionId) continue;
    const [cycle] = await db
      .select({ id: orders.id, paidAt: orders.paidAt })
      .from(orders)
      .where(
        and(
          eq(orders.workspaceId, workspaceId),
          eq(orders.providerSubscriptionId, subscriptionId),
          eq(orders.planId, "pro_yearly"),
          inArray(orders.status, ["paid", "partially_refunded"]),
        ),
      )
      .orderBy(desc(orders.paidAt))
      .limit(1);
    if (!cycle?.paidAt) continue;

    for (const month of yearlyMonthsDue(cycle.paidAt, now)) {
      const added = await grantCredits({
        workspaceId,
        amount: plan.credits,
        reason: "subscription_renewal",
        idempotencyKey: `yearly:${cycle.id}:${month}`,
        orderId: cycle.id,
        note: `Pro yearly, month ${month + 1}`,
      });
      if (added) granted += 1;
    }
  }
  return { workspaces: subscribed.length, grants: granted };
}
