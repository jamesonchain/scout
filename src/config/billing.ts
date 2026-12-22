import type { PlanId } from "@/config/plans";

/** Every plan that can be bought. The free trial never goes through checkout. */
export type PaidPlanId = Exclude<PlanId, "trial">;

export const PAID_PLAN_IDS = ["starter", "pro_monthly", "pro_yearly", "agency", "topup"] as const satisfies readonly PaidPlanId[];

/** The env variable that holds each paid plan's product id at the payment provider. */
export const PLAN_PRODUCT_ENV = {
  starter: "POLAR_PRODUCT_STARTER",
  pro_monthly: "POLAR_PRODUCT_PRO_MONTHLY",
  pro_yearly: "POLAR_PRODUCT_PRO_YEARLY",
  agency: "POLAR_PRODUCT_AGENCY",
  topup: "POLAR_PRODUCT_TOPUP",
} as const satisfies Record<PaidPlanId, string>;

export function isPaidPlanId(value: string): value is PaidPlanId {
  return (PAID_PLAN_IDS as readonly string[]).includes(value);
}
