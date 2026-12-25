import { PROFIT_WINDOW_START } from "@/config/admin";

const DAY_MS = 86_400_000;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** A paid order as the profit report sees it: money only, no customer details. */
export type ProfitOrder = {
  /** The payment provider's order id, so every row can be checked against its dashboard. */
  orderId: string;
  paidAt: Date;
  currency: string;
  planId: string;
  grossCents: number;
  refundedCents: number;
  chargebackCents: number;
  feeCents: number;
  /** The payment provider that took it ("creem", "polar"); its other costs follow from this. */
  provider?: string;
};

/** In-app API spend for one provider over the window. */
export type ApiCostTotal = { provider: string; label: string; calls: number; costMicroUsd: number };

/** A cost entered by hand in /admin. */
export type ManualCostEntry = {
  id: string;
  incurredOn: string;
  category: string;
  description: string;
  currency: string;
  amountCents: number;
};

export type ProfitWindow = {
  /** First day included, YYYY-MM-DD (UTC). */
  from: string;
  /** Last day included, YYYY-MM-DD (UTC). */
  to: string;
  start: Date;
  /** Exclusive: midnight UTC after `to`. */
  end: Date;
};

function isoDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function parseDay(value: string | null | undefined): Date | null {
  if (!value || !DATE_RE.test(value)) return null;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(date.getTime()) || isoDay(date) !== value ? null : date;
}

/**
 * The report's date range in UTC: from the contest start (20 Dec 2026) to
 * today unless valid YYYY-MM-DD bounds are given. A reversed or invalid
 * range falls back to the default.
 */
export function profitWindow(from: string | null | undefined, to: string | null | undefined, now: Date): ProfitWindow {
  const defaultStart = parseDay(PROFIT_WINDOW_START)!;
  const today = parseDay(isoDay(now))!;
  let start = parseDay(from) ?? defaultStart;
  let last = parseDay(to) ?? today;
  if (start > last) {
    start = defaultStart;
    last = today < defaultStart ? defaultStart : today;
  }
  return { from: isoDay(start), to: isoDay(last), start, end: new Date(last.getTime() + DAY_MS) };
}

/** Micro-dollars to whole cents, rounded half up. */
export function microToCents(micro: number): number {
  return Math.round(micro / 10_000);
}

/** What one order kept: gross less refunds, chargebacks and processing fees. */
export function orderNetCents(order: ProfitOrder): number {
  return order.grossCents - order.refundedCents - order.chargebackCents - order.feeCents;
}

export type ProfitSummary = {
  orderCount: number;
  refundCount: number;
  chargebackCount: number;
  grossCents: number;
  refundsCents: number;
  chargebacksCents: number;
  feesCents: number;
  /** Gross less refunds, chargebacks and fees. */
  netRevenueCents: number;
  apiCostsCents: number;
  /** Payout and chargeback fees the provider takes outside each payment's fee (Creem). */
  providerCostsCents: number;
  manualCostsCents: number;
  totalCostsCents: number;
  /** Net revenue less every cost. */
  netProfitCents: number;
  /** Every currency seen; the report assumes one. */
  currencies: string[];
};

export function summarizeProfit(input: {
  orders: readonly ProfitOrder[];
  apiCosts: readonly ApiCostTotal[];
  manualCosts: readonly ManualCostEntry[];
  /** From creemProviderCosts; none when left out. */
  providerCosts?: readonly { amountCents: number }[];
}): ProfitSummary {
  const sum = <T>(items: readonly T[], pick: (item: T) => number) => items.reduce((total, item) => total + pick(item), 0);
  const grossCents = sum(input.orders, (o) => o.grossCents);
  const refundsCents = sum(input.orders, (o) => o.refundedCents);
  const chargebacksCents = sum(input.orders, (o) => o.chargebackCents);
  const feesCents = sum(input.orders, (o) => o.feeCents);
  const netRevenueCents = grossCents - refundsCents - chargebacksCents - feesCents;
  // Rounded per provider, so the report's cost rows add up to this total exactly.
  const apiCostsCents = sum(input.apiCosts, (c) => microToCents(c.costMicroUsd));
  const manualCostsCents = sum(input.manualCosts, (c) => c.amountCents);
  const providerCostsCents = sum(input.providerCosts ?? [], (c) => c.amountCents);
  const totalCostsCents = apiCostsCents + providerCostsCents + manualCostsCents;
  const currencies = [
    ...new Set([...input.orders.map((o) => o.currency), ...input.manualCosts.map((c) => c.currency)].map((c) => c.toLowerCase())),
  ].sort();

  return {
    orderCount: input.orders.length,
    refundCount: input.orders.filter((o) => o.refundedCents > 0).length,
    chargebackCount: input.orders.filter((o) => o.chargebackCents > 0).length,
    grossCents,
    refundsCents,
    chargebacksCents,
    feesCents,
    netRevenueCents,
    apiCostsCents,
    providerCostsCents,
    manualCostsCents,
    totalCostsCents,
    netProfitCents: netRevenueCents - totalCostsCents,
    currencies,
  };
}
