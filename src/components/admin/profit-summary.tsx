import { Banknote, CircleDollarSign, Cpu, Receipt, RotateCcw, ShieldAlert, Wallet, Megaphone } from "lucide-react";
import { StatCard } from "@/components/overview/stat-card";
import { PROVIDER_FEES } from "@/config/billing";
import type { ProfitSummary as Summary } from "@/lib/admin/profit";
import { formatMoneyExact, formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";

const FEE_NOTE = `Estimated: Creem ${PROVIDER_FEES.creem.basisPoints / 100}% + ${PROVIDER_FEES.creem.fixedCents}¢, Polar ${PROVIDER_FEES.polar.basisPoints / 100}% + ${PROVIDER_FEES.polar.fixedCents}¢`;

/**
 * The headline numbers for the window: money in, money back, fees, costs and
 * what is left. Net profit is the last card and is colored by its sign.
 */
export function ProfitSummary({ summary }: { summary: Summary }) {
  const currency = summary.currencies[0] ?? "usd";
  const money = (cents: number) => formatMoneyExact(cents, currency);
  return (
    <section aria-labelledby="profit-summary-heading" className="flex flex-col gap-4">
      <h2 id="profit-summary-heading" className="sr-only">
        Summary
      </h2>
      {summary.currencies.length > 1 ? (
        <p role="alert" className="rounded-[10px] border border-warning/40 bg-warning/10 px-4 py-3 text-sm">
          Orders in more than one currency ({summary.currencies.join(", ").toUpperCase()}). Totals add them as if
          they were {currency.toUpperCase()}.
        </p>
      ) : null}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Gross"
          icon={CircleDollarSign}
          value={money(summary.grossCents)}
          hint={`${formatNumber(summary.orderCount)} ${summary.orderCount === 1 ? "order" : "orders"}, before tax`}
        />
        <StatCard
          label="Refunds"
          icon={RotateCcw}
          value={money(summary.refundsCents)}
          hint={`${formatNumber(summary.refundCount)} refunded`}
        />
        <StatCard
          label="Chargebacks"
          icon={ShieldAlert}
          value={money(summary.chargebacksCents)}
          hint={`${formatNumber(summary.chargebackCount)} lost disputes`}
        />
        <StatCard label="Processing fees" icon={Receipt} value={money(summary.feesCents)} hint={FEE_NOTE} />
        <StatCard label="Net revenue" icon={Banknote} value={money(summary.netRevenueCents)} hint="Gross less the three above" />
        <StatCard label="API costs" icon={Cpu} value={money(summary.apiCostsCents)} hint="Recorded on every paid call" />
        <StatCard
          label="Other costs"
          icon={Megaphone}
          value={money(summary.manualCostsCents + summary.providerCostsCents)}
          hint={summary.providerCostsCents > 0 ? `Includes ${money(summary.providerCostsCents)} in Creem payout and chargeback fees` : "Entered in the Costs tab"}
        />
        <StatCard
          label="Net profit"
          icon={Wallet}
          value={
            <span className={cn(summary.netProfitCents < 0 ? "text-danger" : summary.netProfitCents > 0 && "text-success")}>
              {money(summary.netProfitCents)}
            </span>
          }
          hint="Net revenue less every cost"
        />
      </div>
    </section>
  );
}
