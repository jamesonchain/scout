import { getPlan, type PlanDefinition } from "@/config/plans";
import { formatMoney, formatNumber } from "@/lib/format";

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

/** One sentence covering every plan, for meta descriptions and share cards. */
export function pricingSummary(): string {
  const trial = getPlan("trial");
  const starter = getPlan("starter");
  const pro = getPlan("pro_monthly");
  const agency = getPlan("agency");
  return [
    `Start free with ${formatNumber(trial.credits)} leads.`,
    `Starter ${formatMoney(starter.priceCents)} once for ${formatNumber(starter.credits)} leads,`,
    `Pro ${formatMoney(pro.priceCents)} a month for ${formatNumber(pro.credits)} leads with white label and proposals,`,
    `Agency ${formatMoney(agency.priceCents)} once for ${formatNumber(agency.credits)} leads and ${agency.seats} seats.`,
  ].join(" ");
}
