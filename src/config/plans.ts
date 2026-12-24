import type { PlanFeatures } from "@/db/schema/plans";

export type PlanId =
  | "trial"
  | "starter"
  | "pro_monthly"
  | "pro_yearly"
  | "agency"
  | "topup";

export type PlanDefinition = {
  id: PlanId;
  name: string;
  description: string;
  priceCents: number;
  interval: "one_time" | "monthly" | "yearly";
  credits: number;
  seats: number;
  features: PlanFeatures;
  isTopUp: boolean;
  sortOrder: number;
};

/** Source of truth for pricing. Seeded into the plans table. */
export const PLANS: readonly PlanDefinition[] = [
  {
    id: "trial",
    name: "Free trial",
    description: "Try Scout on 5 real leads. Reports carry a Scout watermark.",
    priceCents: 0,
    interval: "one_time",
    credits: 5,
    seats: 1,
    features: { whiteLabel: false, proposals: false, watermark: true },
    isTopUp: false,
    sortOrder: 0,
  },
  {
    id: "starter",
    name: "Starter",
    description: "100 leads, paid once. No subscription.",
    priceCents: 2900,
    interval: "one_time",
    credits: 100,
    seats: 1,
    features: { whiteLabel: false, proposals: false, watermark: false },
    isTopUp: false,
    sortOrder: 1,
  },
  {
    id: "pro_monthly",
    name: "Pro",
    description: "400 leads every month, white label reports and proposals.",
    priceCents: 4900,
    interval: "monthly",
    credits: 400,
    seats: 1,
    features: { whiteLabel: true, proposals: true, watermark: false },
    isTopUp: false,
    sortOrder: 2,
  },
  {
    id: "pro_yearly",
    name: "Pro (yearly)",
    description: "Pro billed yearly: $390 instead of $588.",
    priceCents: 39000,
    interval: "yearly",
    credits: 400,
    seats: 1,
    features: { whiteLabel: true, proposals: true, watermark: false },
    isTopUp: false,
    sortOrder: 3,
  },
  {
    id: "agency",
    name: "Agency",
    description: "1,000 leads, 3 seats and white label, paid once.",
    priceCents: 14900,
    interval: "one_time",
    credits: 1000,
    seats: 3,
    features: { whiteLabel: true, proposals: true, watermark: false },
    isTopUp: false,
    sortOrder: 4,
  },
  {
    id: "topup",
    name: "Top up",
    description: "100 extra leads for any plan.",
    priceCents: 1900,
    interval: "one_time",
    credits: 100,
    seats: 1,
    features: { whiteLabel: false, proposals: false, watermark: false },
    isTopUp: true,
    sortOrder: 5,
  },
];

export function getPlan(id: PlanId): PlanDefinition {
  const plan = PLANS.find((p) => p.id === id);
  if (!plan) throw new Error(`Unknown plan: ${id}`);
  return plan;
}

/** Display name for a workspace's plan; null means the free trial. */
export function planDisplayName(planId: string | null | undefined): string {
  if (!planId) return getPlan("trial").name;
  return PLANS.find((p) => p.id === planId)?.name ?? "Paid plan";
}

/**
 * Features a workspace has on its current plan; the free trial when it has
 * none or the id is unknown. Top ups never change features.
 */
export function planFeatures(planId: string | null | undefined): PlanDefinition["features"] {
  const plan = PLANS.find((p) => p.id === planId && !p.isTopUp) ?? getPlan("trial");
  return plan.features;
}

/**
 * Rows a workspace can export per day (UTC), so exports serve the leads
 * someone is working, never a bulk list of search results.
 */
export const LEAD_EXPORT_DAILY_LIMIT = 200;

/** CRM ready exports (contacts, issues, report links) come with any paid plan: Starter and above. */
export function canExportLeads(planId: string | null | undefined): boolean {
  const plan = PLANS.find((p) => p.id === planId && !p.isTopUp);
  return plan !== undefined && plan.id !== "trial";
}
