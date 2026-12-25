import "server-only";
import { and, asc, count, desc, gte, inArray, lt, lte, sql, sum } from "drizzle-orm";
import { API_COST_LABELS } from "@/config/admin";
import { db } from "@/db";
import { manualCosts } from "@/db/schema/manual-costs";
import { orders } from "@/db/schema/orders";
import { usageCosts, type CostProvider } from "@/db/schema/usage-costs";
import {
  type ApiCostTotal,
  type ManualCostEntry,
  type ProfitOrder,
  type ProfitSummary,
  type ProfitWindow,
  summarizeProfit,
} from "@/lib/admin/profit";
import { creemProviderCosts, type ProviderCost } from "@/lib/admin/provider-costs";

/** Orders that took money: paid, and those later refunded in part or in full. */
const MONEY_STATUSES = ["paid", "partially_refunded", "refunded"] as const;

/**
 * Orders paid in the window, oldest first. Selects money columns only: no
 * workspace, user or customer fields ever leave the database here.
 */
export async function getProfitOrders(window: ProfitWindow): Promise<ProfitOrder[]> {
  const rows = await db
    .select({
      orderId: orders.providerOrderId,
      paidAt: orders.paidAt,
      createdAt: orders.createdAt,
      currency: orders.currency,
      planId: orders.planId,
      grossCents: orders.amountCents,
      refundedCents: orders.refundedCents,
      chargebackCents: orders.chargebackCents,
      feeCents: orders.feeCents,
      provider: orders.provider,
    })
    .from(orders)
    .where(
      and(
        inArray(orders.status, [...MONEY_STATUSES]),
        gte(sql`coalesce(${orders.paidAt}, ${orders.createdAt})`, window.start),
        lt(sql`coalesce(${orders.paidAt}, ${orders.createdAt})`, window.end),
      ),
    )
    .orderBy(asc(sql`coalesce(${orders.paidAt}, ${orders.createdAt})`));

  return rows.map(({ paidAt, createdAt, ...row }) => ({ ...row, paidAt: paidAt ?? createdAt }));
}

/** In-app API spend in the window, one row per provider, biggest first. */
export async function getApiCostTotals(window: ProfitWindow): Promise<ApiCostTotal[]> {
  const rows = await db
    .select({
      provider: usageCosts.provider,
      calls: count(),
      costMicroUsd: sum(usageCosts.costMicroUsd).mapWith(Number),
    })
    .from(usageCosts)
    .where(and(gte(usageCosts.createdAt, window.start), lt(usageCosts.createdAt, window.end)))
    .groupBy(usageCosts.provider)
    .orderBy(desc(sum(usageCosts.costMicroUsd)));

  return rows.map((row) => ({
    ...row,
    costMicroUsd: row.costMicroUsd ?? 0,
    label: API_COST_LABELS[row.provider as CostProvider] ?? row.provider,
  }));
}

/** Costs entered by hand for days in the window, newest first. */
export async function getManualCosts(window: ProfitWindow): Promise<ManualCostEntry[]> {
  return db
    .select({
      id: manualCosts.id,
      incurredOn: manualCosts.incurredOn,
      category: manualCosts.category,
      description: manualCosts.description,
      currency: manualCosts.currency,
      amountCents: manualCosts.amountCents,
    })
    .from(manualCosts)
    .where(and(gte(manualCosts.incurredOn, window.from), lte(manualCosts.incurredOn, window.to)))
    .orderBy(desc(manualCosts.incurredOn), desc(manualCosts.createdAt));
}

export type ProfitReport = {
  window: ProfitWindow;
  orders: ProfitOrder[];
  apiCosts: ApiCostTotal[];
  /** Payout and chargeback fees outside each payment's fee (Creem), estimated. */
  providerCosts: ProviderCost[];
  manualCosts: ManualCostEntry[];
  summary: ProfitSummary;
};

/** Everything the admin profit view and its CSV export show, for one window. */
export async function getProfitReport(window: ProfitWindow): Promise<ProfitReport> {
  const [orderRows, apiCosts, manual] = await Promise.all([
    getProfitOrders(window),
    getApiCostTotals(window),
    getManualCosts(window),
  ]);
  const providerCosts = creemProviderCosts(orderRows);
  return {
    window,
    orders: orderRows,
    apiCosts,
    providerCosts,
    manualCosts: manual,
    summary: summarizeProfit({ orders: orderRows, apiCosts, manualCosts: manual, providerCosts }),
  };
}
