import { MANUAL_COST_LABELS, type ManualCostCategory } from "@/config/admin";
import { csvCell } from "@/lib/csv";
import {
  type ApiCostTotal,
  type ManualCostEntry,
  type ProfitOrder,
  type ProfitSummary,
  type ProfitWindow,
  microToCents,
  orderNetCents,
} from "./profit";
import type { ProviderCost } from "./provider-costs";

type Cell = string | number | null;

/** Cents as a plain number of dollars, e.g. 2900 -> 29, 1250 -> 12.5. Never a string, so spreadsheets can sum it. */
export function dollars(cents: number): number {
  return Math.round(cents) / 100;
}

function line(cells: Cell[]): string {
  return cells.map(csvCell).join(",");
}

/**
 * The profit report as one CSV file, in three sections:
 *
 * 1. ORDERS: order id, date, currency, gross amount, refunds, chargebacks,
 *    payment processing fees and net, one row per order.
 * 2. COSTS: in-app API spend per provider (from usage_costs), the payment
 *    provider's payout and chargeback fees (Creem, estimated) and costs
 *    entered by hand in /admin.
 * 3. SUMMARY: totals and net profit for the window.
 *
 * No customer names, emails or other personal details are included: the
 * inputs carry none.
 */
export function buildProfitCsv(input: {
  window: ProfitWindow;
  generatedAt: Date;
  orders: readonly ProfitOrder[];
  apiCosts: readonly ApiCostTotal[];
  /** Payout and chargeback fees outside each payment's fee (Creem). */
  providerCosts?: readonly ProviderCost[];
  manualCosts: readonly ManualCostEntry[];
  summary: ProfitSummary;
}): string {
  const { window, summary } = input;
  const currency = summary.currencies[0] ?? "usd";
  const period = `${window.from} to ${window.to}`;
  const rows: Cell[][] = [
    ["Scout profit report"],
    ["window_start", window.from],
    ["window_end", window.to],
    ["generated_at", input.generatedAt.toISOString()],
    [],
    ["ORDERS"],
    ["order_id", "date", "currency", "gross_amount", "refunds", "chargebacks", "payment_processing_fees", "net"],
    ...input.orders.map((o) => [
      o.orderId,
      o.paidAt.toISOString().slice(0, 10),
      o.currency.toUpperCase(),
      dollars(o.grossCents),
      dollars(o.refundedCents),
      dollars(o.chargebackCents),
      dollars(o.feeCents),
      dollars(orderNetCents(o)),
    ]),
    [
      "TOTAL",
      "",
      currency.toUpperCase(),
      dollars(summary.grossCents),
      dollars(summary.refundsCents),
      dollars(summary.chargebacksCents),
      dollars(summary.feesCents),
      dollars(summary.netRevenueCents),
    ],
    [],
    ["COSTS"],
    ["date", "type", "category", "description", "currency", "amount"],
    ...input.apiCosts.map((c) => [
      period,
      "api",
      c.label,
      `${c.calls} calls`,
      "USD",
      dollars(microToCents(c.costMicroUsd)),
    ]),
    ...(input.providerCosts ?? []).map((c) => [period, "payment_provider", c.label, c.detail, currency.toUpperCase(), dollars(c.amountCents)]),
    ...input.manualCosts.map((c) => [
      c.incurredOn,
      "manual",
      MANUAL_COST_LABELS[c.category as ManualCostCategory] ?? c.category,
      c.description,
      c.currency.toUpperCase(),
      dollars(c.amountCents),
    ]),
    ["TOTAL", "", "", "", currency.toUpperCase(), dollars(summary.totalCostsCents)],
    [],
    ["SUMMARY"],
    ["item", "amount"],
    ["gross_amount", dollars(summary.grossCents)],
    ["refunds", dollars(summary.refundsCents)],
    ["chargebacks", dollars(summary.chargebacksCents)],
    ["payment_processing_fees", dollars(summary.feesCents)],
    ["net_revenue", dollars(summary.netRevenueCents)],
    ["api_costs", dollars(summary.apiCostsCents)],
    ["payment_provider_costs", dollars(summary.providerCostsCents)],
    ["other_costs", dollars(summary.manualCostsCents)],
    ["net_profit", dollars(summary.netProfitCents)],
  ];
  return rows.map(line).join("\r\n") + "\r\n";
}

/** File name for a download, e.g. scout-profit-2026-12-20-to-2026-12-24.csv. */
export function profitCsvFilename(window: ProfitWindow): string {
  return `scout-profit-${window.from}-to-${window.to}.csv`;
}
