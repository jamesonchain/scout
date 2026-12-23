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

/**
 * Polar's merchant of record fee, used to estimate fees per order for the
 * profit records: 4% plus 40 cents per transaction. Orders do not carry the
 * fee, so this is an estimate; see DECISIONS.md.
 */
export const PROVIDER_FEE = { basisPoints: 400, fixedCents: 40 } as const;

/** What each plan card lists, in order. Kept beside the prices in plans.ts. */
export const PLAN_HIGHLIGHTS: Record<Exclude<PaidPlanId, "pro_yearly">, readonly string[]> = {
  starter: ["100 leads, paid once", "Audit reports and outreach drafts", "CRM export with contacts", "Credits never expire"],
  pro_monthly: ["400 leads every month", "White label reports", "Proposals with online accept"],
  agency: ["1,000 leads, paid once", "3 seats for your team", "White label reports and proposals"],
  topup: ["100 more leads", "Works on any plan", "Credits never expire"],
};

/** What the free trial card lists on the marketing site. */
export const TRIAL_HIGHLIGHTS: readonly string[] = [
  "5 leads, no card needed",
  "Search businesses anywhere, free",
  "Audit reports and outreach drafts",
  "Reports carry a Scout watermark",
];

/** Days after a payment in which a refund can be requested (see /refund-policy). */
export const REFUND_WINDOW_DAYS = 14;
