import { PAID_PLAN_IDS, PLAN_PRODUCT_ENV, type PaidPlanId } from "@/config/billing";

type ProductEnv = Partial<Record<(typeof PLAN_PRODUCT_ENV)[PaidPlanId], string | undefined>>;

/** Each paid plan's product id at the provider; plans without one cannot be bought yet. */
export function productIdsByPlan(source: ProductEnv): Partial<Record<PaidPlanId, string>> {
  const ids: Partial<Record<PaidPlanId, string>> = {};
  for (const planId of PAID_PLAN_IDS) {
    const value = source[PLAN_PRODUCT_ENV[planId]];
    if (value) ids[planId] = value;
  }
  return ids;
}

/** The plan a provider product id sells, or null for a product Scout does not know. */
export function planForProduct(source: ProductEnv, productId: string | null | undefined): PaidPlanId | null {
  if (!productId) return null;
  const ids = productIdsByPlan(source);
  return PAID_PLAN_IDS.find((planId) => ids[planId] === productId) ?? null;
}
