import { FileText, Receipt } from "lucide-react";
import Link from "next/link";
import { EmptyState } from "@/components/states/empty-state";
import { Button } from "@/components/ui/button";
import { planDisplayName } from "@/config/plans";
import { routes } from "@/config/routes";
import { formatMoney, formatNumber } from "@/lib/format";
import { orderStatusLabel } from "@/lib/billing/status-copy";
import { cn } from "@/lib/utils";

type Order = {
  id: string;
  planId: string;
  status: string;
  currency: string;
  amountCents: number;
  taxCents: number;
  refundedCents: number;
  chargebackCents: number;
  disputeStatus: string | null;
  creditsGranted: number;
  paidAt: Date | null;
  createdAt: Date;
};

const shortDate = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

const TONE = {
  success: "text-success",
  neutral: "text-muted-foreground",
  warning: "text-warning",
  danger: "text-danger",
} as const;

/** Every payment the workspace made, newest first, with invoice links. */
export function OrderHistory({ orders }: { orders: Order[] }) {
  return (
    <section aria-labelledby="orders-heading" className="flex flex-col gap-4">
      <h2 id="orders-heading" className="text-base font-medium">
        Payment history
      </h2>
      {orders.length === 0 ? (
        <EmptyState
          icon={Receipt}
          title="No payments yet"
          description="Your purchases, refunds and invoices show up here."
          action={
            <Button asChild size="sm" variant="outline">
              <Link href="#plans">See plans</Link>
            </Button>
          }
        />
      ) : (
        <div className="overflow-x-auto rounded-[10px] border">
          <table className="w-full text-sm">
            <thead className="border-b bg-muted/40 text-left text-xs text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-2.5 font-medium">Date</th>
                <th scope="col" className="px-4 py-2.5 font-medium">Plan</th>
                <th scope="col" className="px-4 py-2.5 text-right font-medium">Amount</th>
                <th scope="col" className="px-4 py-2.5 text-right font-medium">Leads</th>
                <th scope="col" className="px-4 py-2.5 font-medium">Status</th>
                <th scope="col" className="px-4 py-2.5 font-medium">
                  <span className="sr-only">Invoice</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {orders.map((order) => {
                const status = orderStatusLabel(order);
                return (
                  <tr key={order.id}>
                    <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">
                      {shortDate.format(order.paidAt ?? order.createdAt)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">{planDisplayName(order.planId)}</td>
                    <td className="num px-4 py-3 text-right whitespace-nowrap">
                      {formatMoney(order.amountCents + order.taxCents, order.currency)}
                      {order.refundedCents > 0 ? (
                        <span className="block text-xs text-muted-foreground">
                          {formatMoney(order.refundedCents, order.currency)} refunded
                        </span>
                      ) : null}
                    </td>
                    <td className="num px-4 py-3 text-right">{formatNumber(order.creditsGranted)}</td>
                    <td className={cn("px-4 py-3 whitespace-nowrap", TONE[status.tone])}>{status.label}</td>
                    <td className="px-4 py-3 text-right">
                      <Button asChild size="sm" variant="ghost">
                        <a href={routes.invoice(order.id)} target="_blank" rel="noopener">
                          <FileText aria-hidden="true" />
                          Invoice
                        </a>
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
