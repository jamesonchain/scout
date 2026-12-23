import type { Metadata } from "next";
import { ManualCostForm } from "@/components/admin/manual-cost-form";
import { ManualCostList } from "@/components/admin/manual-cost-list";
import { WindowForm } from "@/components/admin/window-form";
import { routes } from "@/config/routes";
import { profitWindow } from "@/lib/admin/profit";
import { requireAdmin } from "@/server/admin/guard";
import { getManualCosts } from "@/server/admin/profit";

export const metadata: Metadata = { title: "Admin: costs", robots: { index: false } };

const value = (param: string | string[] | undefined) => (typeof param === "string" ? param : undefined);

/** Costs paid outside the app, entered by hand so the profit report is complete. */
export default async function AdminCostsPage({ searchParams }: PageProps<"/admin/costs">) {
  await requireAdmin();
  const params = await searchParams;
  const now = new Date();
  const window = profitWindow(value(params.from), value(params.to), now);
  const costs = await getManualCosts(window);

  return (
    <div className="flex flex-col gap-10">
      <ManualCostForm today={now.toISOString().slice(0, 10)} />
      <WindowForm window={window} action={routes.adminCosts} />
      <ManualCostList costs={costs} />
    </div>
  );
}
