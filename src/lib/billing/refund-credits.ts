export type RefundCreditsInput = {
  /** Credits the order granted. */
  creditsGranted: number;
  /** What the customer paid for the order, in cents. */
  amountCents: number;
  /** Total refunded so far, in cents, including this refund. */
  refundedCents: number;
  /** Credits already taken back for earlier refunds of this order. */
  alreadyRevoked: number;
  /** The workspace's balance now. */
  balance: number;
};

/**
 * How many credits to take back after a refund. Credits come back in
 * proportion to the money refunded, so a full refund takes back everything
 * the order granted. Never more than the workspace still holds: spent credits
 * cannot be un-spent, and the balance never goes below zero.
 */
export function creditsToRevoke(input: RefundCreditsInput): number {
  const { creditsGranted, amountCents, refundedCents, alreadyRevoked, balance } = input;
  if (creditsGranted <= 0 || refundedCents <= 0) return 0;
  const share = amountCents > 0 ? Math.min(1, refundedCents / amountCents) : 1;
  const target = Math.min(creditsGranted, Math.round(creditsGranted * share));
  const due = target - alreadyRevoked;
  return Math.max(0, Math.min(due, balance));
}
