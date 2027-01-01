import Link from "next/link";
import { MANUAL_COST_LABELS, type ManualCostCategory } from "@/config/admin";
import { routes } from "@/config/routes";
import { type ApiCostTotal, type ManualCostEntry, type ProfitSummary, microToCents } from "@/lib/admin/profit";
import type { ProviderCost } from "@/lib/admin/provider-costs";
import { formatMoneyExact, formatNumber } from "@/lib/format";

/**
 * The costs section of the profit report: in-app API spend per provider
 * (recorded in usage_costs on every paid call), the payment provider's
 * payout and chargeback fees, then costs paid outside the app, entered by
 * hand.
 */
export function ProfitCosts({
  apiCosts,
  providerCosts = [],
  manualCosts,
  summary,
}: {
  apiCosts: ApiCostTotal[];
  providerCosts?: ProviderCost[];
  manualCosts: ManualCostEntry[];
  summary: ProfitSummary;
}) {
  const currency = summary.currencies[0] ?? "usd";
  return (
    <section aria-labelledby="profit-costs-heading" className="flex flex-col gap-4">
      <div className="flex items-end justify-between gap-4">
        <h2 id="profit-costs-heading" className="text-base font-medium">
          Costs
        </h2>
        <Link href={routes.adminCosts} className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
          Add a cost
        </Link>
      </div>
      <div className="flex flex-col gap-3 md:hidden">
        {[...apiCosts.map((cost) => ({ key: cost.provider, label: cost.label, detail: `API, ${formatNumber(cost.calls)} ${cost.calls === 1 ? "call" : "calls"}`, amount: formatMoneyExact(microToCents(cost.costMicroUsd)) })), ...providerCosts.map((cost) => ({ key: cost.label, label: cost.label, detail: cost.detail, amount: formatMoneyExact(cost.amountCents, currency) })), ...manualCosts.map((cost) => ({ key: cost.id, label: MANUAL_COST_LABELS[cost.category as ManualCostCategory] ?? cost.category, detail: `${cost.incurredOn}, ${cost.description}`, amount: formatMoneyExact(cost.amountCents, cost.currency) }))].map((cost) => <article key={cost.key} className="mobile-card flex items-center justify-between gap-3"><div className="min-w-0"><p className="font-medium">{cost.label}</p><p className="truncate text-sm text-muted-foreground">{cost.detail}</p></div><span className="num shrink-0">{cost.amount}</span></article>)}
      </div>
      <div className="hidden overflow-x-auto rounded-lg border md:block">
        <table className="w-full text-sm">
          <thead className="border-b bg-muted/40 text-left text-xs text-muted-foreground">
            <tr>
              <th scope="col" className="px-4 py-2.5 font-medium">Source</th>
              <th scope="col" className="px-4 py-2.5 font-medium">Detail</th>
              <th scope="col" className="px-4 py-2.5 text-right font-medium">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {apiCosts.length === 0 && providerCosts.length === 0 && manualCosts.length === 0 ? (
              <tr>
                <td colSpan={3} className="px-4 py-6 text-center text-muted-foreground">
                  No costs in this window yet.
                </td>
              </tr>
            ) : null}
            {apiCosts.map((cost) => (
              <tr key={cost.provider}>
                <td className="px-4 py-2.5">{cost.label}</td>
                <td className="px-4 py-2.5 text-muted-foreground">
                  API, <span className="num">{formatNumber(cost.calls)}</span> {cost.calls === 1 ? "call" : "calls"}
                </td>
                <td className="num px-4 py-2.5 text-right">{formatMoneyExact(microToCents(cost.costMicroUsd))}</td>
              </tr>
            ))}
            {providerCosts.map((cost) => (
              <tr key={cost.label}>
                <td className="px-4 py-2.5">{cost.label}</td>
                <td className="px-4 py-2.5 text-muted-foreground">{cost.detail}</td>
                <td className="num px-4 py-2.5 text-right">{formatMoneyExact(cost.amountCents, currency)}</td>
              </tr>
            ))}
            {manualCosts.map((cost) => (
              <tr key={cost.id}>
                <td className="px-4 py-2.5">{MANUAL_COST_LABELS[cost.category as ManualCostCategory] ?? cost.category}</td>
                <td className="px-4 py-2.5 text-muted-foreground">
                  <span className="num">{cost.incurredOn}</span>, {cost.description}
                </td>
                <td className="num px-4 py-2.5 text-right">{formatMoneyExact(cost.amountCents, cost.currency)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot className="border-t bg-muted/40 font-medium">
            <tr>
              <th scope="row" colSpan={2} className="px-4 py-2.5 text-left">
                Total costs
              </th>
              <td className="num px-4 py-2.5 text-right">{formatMoneyExact(summary.totalCostsCents, currency)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  );
}
