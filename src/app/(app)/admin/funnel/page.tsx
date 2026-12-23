import type { Metadata } from "next";
import { Users } from "lucide-react";
import Link from "next/link";
import { FunnelChart } from "@/components/admin/funnel-chart";
import { WindowForm } from "@/components/admin/window-form";
import { EmptyState } from "@/components/states/empty-state";
import { Button } from "@/components/ui/button";
import { routes } from "@/config/routes";
import { funnelSteps } from "@/lib/admin/funnel";
import { profitWindow } from "@/lib/admin/profit";
import { requireAdmin } from "@/server/admin/guard";
import { getFunnelCounts } from "@/server/admin/funnel";

export const metadata: Metadata = { title: "Admin: funnel", robots: { index: false } };

const value = (param: string | string[] | undefined) => (typeof param === "string" ? param : undefined);

/** How people who signed up in the window moved from sign up to paying. */
export default async function AdminFunnelPage({ searchParams }: PageProps<"/admin/funnel">) {
  await requireAdmin();
  const params = await searchParams;
  const window = profitWindow(value(params.from), value(params.to), new Date());
  const steps = funnelSteps(await getFunnelCounts(window));

  return (
    <div className="flex flex-col gap-10">
      <WindowForm window={window} action={routes.adminFunnel} />
      <section aria-labelledby="funnel-heading" className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 id="funnel-heading" className="text-base font-medium">
            Conversion funnel
          </h2>
          <p className="text-sm text-muted-foreground">
            People who signed up between <span className="num">{window.from}</span> and{" "}
            <span className="num">{window.to}</span>, and how far each got.
          </p>
        </div>
        {steps[0]!.count === 0 ? (
          <EmptyState
            icon={Users}
            title="No sign ups in this window"
            description="The funnel fills in as people sign up and start using Scout."
            action={
              <Button asChild size="sm" variant="outline">
                <Link href={routes.adminFunnel}>Show the whole contest window</Link>
              </Button>
            }
          />
        ) : (
          <div className="rounded-[10px] border bg-card p-6">
            <FunnelChart steps={steps} />
          </div>
        )}
      </section>
    </div>
  );
}
