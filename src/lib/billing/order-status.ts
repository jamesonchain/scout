export type PaidOrderStatus = "paid" | "partially_refunded" | "refunded";

/** An order's status once refundedCents of amountCents has been refunded. */
export function orderStatusAfterRefund(amountCents: number, refundedCents: number): PaidOrderStatus {
  if (refundedCents <= 0) return "paid";
  return refundedCents >= amountCents ? "refunded" : "partially_refunded";
}
