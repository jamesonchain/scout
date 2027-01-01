import { Receipt } from "lucide-react";
import Link from "next/link";
import { EmptyState } from "@/components/states/empty-state";
import { Button } from "@/components/ui/button";
import { planDisplayName } from "@/config/plans";
import { routes } from "@/config/routes";
import { orderNetCents, type ProfitOrder, type ProfitSummary } from "@/lib/admin/profit";
import { formatMoneyExact } from "@/lib/format";
import { cn } from "@/lib/utils";

const shortDate = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

const COLUMNS = ["Gross", "Refunds", "Chargebacks", "Fees", "Net"] as const;

function Money({ cents, currency, muted }: { cents: number; currency: string; muted?: boolean }) {
  return (
    <td className={cn("num px-4 py-2.5 text-right whitespace-nowrap", muted && cents === 0 && "text-muted-foreground")}>
      {formatMoneyExact(cents, currency)}
    </td>
  );
}

/**
 * Every order paid in the window, in the profit report's column order, with
 * what each one kept. Shows no customer details: only the provider's order id.
 */
export function ProfitOrdersTable({
  orders,
  summary,
  customWindow,
}: {
  orders: ProfitOrder[];
  summary: ProfitSummary;
  /** True when a range other than the contest window is shown. */
  customWindow: boolean;
}) {
  const currency = summary.currencies[0] ?? "usd";
  return (
    <section aria-labelledby="profit-orders-heading" className="flex flex-col gap-4">
      <h2 id="profit-orders-heading" className="text-base font-medium">
        Orders
      </h2>
      {orders.length === 0 ? (
        <EmptyState
          icon={Receipt}
          title="No paid orders in this window"
          description="Orders appear here as soon as the payment provider confirms a payment."
          action={
            <Button asChild size="sm" variant="outline">
              {customWindow ? (
                <Link href={routes.admin}>Show the whole contest window</Link>
              ) : (
                <Link href={routes.pricing}>Open the pricing page</Link>
              )}
            </Button>
          }
        />
      ) : (
        <>
        <div className="flex flex-col gap-3 md:hidden">
          {orders.map((order) => {
            const net = orderNetCents(order);
            return <article key={order.orderId} className="mobile-card flex flex-col gap-2">
              <div className="flex items-start justify-between gap-3"><span className="font-mono text-xs">{order.orderId}</span><span className="text-sm text-muted-foreground">{shortDate.format(order.paidAt)}</span></div>
              <p className="font-medium">{planDisplayName(order.planId)} · {order.currency.toUpperCase()}</p>
              <dl className="grid grid-cols-2 gap-2 border-t pt-2 text-sm"><div><dt className="text-xs text-muted-foreground">Gross</dt><dd>{formatMoneyExact(order.grossCents, order.currency)}</dd></div><div><dt className="text-xs text-muted-foreground">Net</dt><dd className={cn(net < 0 && "text-danger")}>{formatMoneyExact(net, order.currency)}</dd></div></dl>
            </article>;
          })}
        </div>
        <div className="hidden overflow-x-auto rounded-lg border md:block">
          <table className="w-full text-sm">
            <thead className="border-b bg-muted/40 text-left text-xs text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-2.5 font-medium">Order id</th>
                <th scope="col" className="px-4 py-2.5 font-medium">Date</th>
                <th scope="col" className="px-4 py-2.5 font-medium">Plan</th>
                <th scope="col" className="px-4 py-2.5 font-medium">Currency</th>
                {COLUMNS.map((column) => (
                  <th key={column} scope="col" className="px-4 py-2.5 text-right font-medium">
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y">
              {orders.map((order) => {
                const net = orderNetCents(order);
                return (
                  <tr key={order.orderId}>
                    <td className="max-w-40 truncate px-4 py-2.5 font-mono text-xs" title={order.orderId}>
                      {order.orderId}
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap">{shortDate.format(order.paidAt)}</td>
                    <td className="px-4 py-2.5 whitespace-nowrap">{planDisplayName(order.planId)}</td>
                    <td className="px-4 py-2.5 uppercase">{order.currency}</td>
                    <Money cents={order.grossCents} currency={order.currency} />
                    <Money cents={order.refundedCents} currency={order.currency} muted />
                    <Money cents={order.chargebackCents} currency={order.currency} muted />
                    <Money cents={order.feeCents} currency={order.currency} muted />
                    <td className={cn("num px-4 py-2.5 text-right font-medium whitespace-nowrap", net < 0 && "text-danger")}>
                      {formatMoneyExact(net, order.currency)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot className="border-t bg-muted/40 font-medium">
              <tr>
                <th scope="row" colSpan={4} className="px-4 py-2.5 text-left">
                  Total
                </th>
                <Money cents={summary.grossCents} currency={currency} />
                <Money cents={summary.refundsCents} currency={currency} />
                <Money cents={summary.chargebacksCents} currency={currency} />
                <Money cents={summary.feesCents} currency={currency} />
                <Money cents={summary.netRevenueCents} currency={currency} />
              </tr>
            </tfoot>
          </table>
        </div>
        </>
      )}
    </section>
  );
}
