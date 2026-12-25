import { CREEM_CHARGEBACK_FEE_CENTS, CREEM_PAYOUT_FEE } from "@/config/billing";
import { orderNetCents, type ProfitOrder } from "./profit";

/** A cost the payment provider takes outside each payment's own fee. */
export type ProviderCost = { label: string; detail: string; amountCents: number };

/**
 * The payout a payment lands in: Creem pays out on the 1st and the 15th,
 * so a payment on the 1st to the 14th goes out on the 15th, and one from
 * the 15th on goes out on the 1st of next month. YYYY-MM-DD, UTC.
 */
export function creemPayoutDay(paidAt: Date): string {
  const y = paidAt.getUTCFullYear();
  const m = paidAt.getUTCMonth();
  const day = paidAt.getUTCDate() < 15 ? new Date(Date.UTC(y, m, 15)) : new Date(Date.UTC(y, m + 1, 1));
  return day.toISOString().slice(0, 10);
}

/** One payout's fee: 1% or 7 USD, whichever is higher. */
export function creemPayoutFeeCents(payoutCents: number): number {
  if (payoutCents <= 0) return 0;
  return Math.max(CREEM_PAYOUT_FEE.minimumCents, Math.round((payoutCents * CREEM_PAYOUT_FEE.basisPoints) / 10_000));
}

/**
 * Creem's costs beyond each payment's processing fee, estimated from the
 * orders in the window: a payout fee for each payout date (what the orders
 * kept after refunds, chargebacks and fees; a balance under 50 USD waits
 * for the next payout), and 25 USD for each chargeback. Empty when no
 * order went through Creem.
 */
export function creemProviderCosts(orders: readonly ProfitOrder[]): ProviderCost[] {
  const creem = orders.filter((o) => o.provider === "creem").sort((a, b) => a.paidAt.getTime() - b.paidAt.getTime());
  if (creem.length === 0) return [];

  const byPayout = new Map<string, number>();
  for (const order of creem) {
    const day = creemPayoutDay(order.paidAt);
    byPayout.set(day, (byPayout.get(day) ?? 0) + orderNetCents(order));
  }
  let carried = 0;
  let payouts = 0;
  let payoutFees = 0;
  for (const net of byPayout.values()) {
    const balance = carried + net;
    if (balance >= CREEM_PAYOUT_FEE.minimumPayoutCents) {
      payouts += 1;
      payoutFees += creemPayoutFeeCents(balance);
      carried = 0;
    } else {
      carried = Math.max(0, balance);
    }
  }

  const chargebacks = creem.filter((o) => o.chargebackCents > 0).length;
  const costs: ProviderCost[] = [];
  if (payouts > 0) {
    costs.push({
      label: "Creem payout fees",
      detail: `Estimated: ${payouts} ${payouts === 1 ? "payout" : "payouts"} at 1% or $7, whichever is higher`,
      amountCents: payoutFees,
    });
  }
  if (chargebacks > 0) {
    costs.push({
      label: "Creem chargeback fees",
      detail: `${chargebacks} ${chargebacks === 1 ? "chargeback" : "chargebacks"} at $25`,
      amountCents: chargebacks * CREEM_CHARGEBACK_FEE_CENTS,
    });
  }
  return costs;
}
