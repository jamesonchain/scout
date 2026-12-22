import type { PaidPlanId } from "@/config/billing";

export type OrderCreditReason = "purchase" | "subscription_renewal" | "top_up";

/** The ledger reason for credits granted by a paid order. */
export function creditReasonForOrder(planId: PaidPlanId, billingReason: string | null): OrderCreditReason {
  if (planId === "topup") return "top_up";
  if (billingReason === "subscription_cycle") return "subscription_renewal";
  return "purchase";
}
