import type { PaidPlanId } from "@/config/billing";

/** Subscription statuses that keep the plan's features. past_due keeps them while the provider retries. */
export const ACTIVE_SUBSCRIPTION_STATUSES = ["active", "trialing", "past_due"] as const;

/** Higher wins when a workspace holds more than one plan. */
const PLAN_RANK: Record<Exclude<PaidPlanId, "topup">, number> = {
  starter: 1,
  pro_monthly: 2,
  pro_yearly: 2,
  agency: 3,
};

export type PlanSource = {
  /** The subscription's plan and provider status, if the workspace has one. */
  subscription: { planId: string; status: string | null } | null;
  /** The workspace's orders: one time plans count while paid or partly refunded. */
  orders: { planId: string; status: string }[];
};

function isRankedPlan(planId: string): planId is keyof typeof PLAN_RANK {
  return planId in PLAN_RANK;
}

/**
 * The plan a workspace is on: the best of an active subscription and any
 * one time plan it bought and has not had fully refunded. Top ups never set
 * a plan. Null means the free trial.
 */
export function resolvePlan({ subscription, orders }: PlanSource): PaidPlanId | null {
  const held: (keyof typeof PLAN_RANK)[] = [];
  if (
    subscription &&
    isRankedPlan(subscription.planId) &&
    (ACTIVE_SUBSCRIPTION_STATUSES as readonly (string | null)[]).includes(subscription.status)
  ) {
    held.push(subscription.planId);
  }
  for (const order of orders) {
    const subscriptionPlan = order.planId === "pro_monthly" || order.planId === "pro_yearly";
    if (subscriptionPlan || !isRankedPlan(order.planId)) continue;
    if (order.status === "paid" || order.status === "partially_refunded") held.push(order.planId);
  }
  if (held.length === 0) return null;
  return held.reduce((best, planId) => (PLAN_RANK[planId] > PLAN_RANK[best] ? planId : best));
}
