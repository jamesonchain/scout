import { getPlan, type PlanDefinition } from "@/config/plans";
import { formatMoney } from "@/lib/format";

/** What a year of Pro monthly costs, less the yearly price. */
export function proYearlySavingsCents(): number {
  return getPlan("pro_monthly").priceCents * 12 - getPlan("pro_yearly").priceCents;
}

/** "Save $198 a year", from the plan config. */
export function proYearlySavingsLabel(): string {
  return `Save ${formatMoney(proYearlySavingsCents())} a year`;
}

const PRICE_SUFFIX: Record<PlanDefinition["interval"], string> = {
  one_time: "once",
  monthly: "/month",
  yearly: "/year",
};

/** "$29 once", "$49/month": a plan's price as every page shows it. */
export function planPriceParts(plan: PlanDefinition): { amount: string; suffix: string } {
  return { amount: formatMoney(plan.priceCents), suffix: PRICE_SUFFIX[plan.interval] };
}

/** Cost of one lead on a plan, in cents, rounded to the nearest cent. */
export function costPerLeadCents(plan: PlanDefinition): number {
  return Math.round(plan.priceCents / plan.credits);
}
