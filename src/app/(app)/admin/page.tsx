import type { Metadata } from "next";
import { ProfitCosts } from "@/components/admin/profit-costs";
import { ProfitOrdersTable } from "@/components/admin/profit-orders-table";
import { ProfitSummary } from "@/components/admin/profit-summary";
import { WindowForm } from "@/components/admin/window-form";
import { routes } from "@/config/routes";
import { profitWindow } from "@/lib/admin/profit";
import { requireAdmin } from "@/server/admin/guard";
import { getProfitReport } from "@/server/admin/profit";

export const metadata: Metadata = { title: "Admin: profit", robots: { index: false } };

const value = (param: string | string[] | undefined) => (typeof param === "string" ? param : undefined);

/**
 * The profit report: orders with refunds, chargebacks and processing fees,
 * then API and outside costs, and net profit for the contest window
 * (from 20 Dec 2026) or a picked range. No customer details are shown.
 */
export default async function AdminProfitPage({ searchParams }: PageProps<"/admin">) {
  await requireAdmin();
  const params = await searchParams;
  const now = new Date();
  const window = profitWindow(value(params.from), value(params.to), now);
  const contest = profitWindow(undefined, undefined, now);
  const custom = window.from !== contest.from || window.to !== contest.to;
  const report = await getProfitReport(window);

  return (
    <div className="flex flex-col gap-10">
      <WindowForm
        window={window}
        action={routes.admin}
        csvHref={`${routes.adminProfitCsv}?from=${window.from}&to=${window.to}`}
      />
      <ProfitSummary summary={report.summary} />
      <ProfitOrdersTable orders={report.orders} summary={report.summary} customWindow={custom} />
      <ProfitCosts apiCosts={report.apiCosts} providerCosts={report.providerCosts} manualCosts={report.manualCosts} summary={report.summary} />
    </div>
  );
}
