import { CircleDollarSign, Eye, Radar, ScanSearch, Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/layout/container";
import { PageHeader } from "@/components/layout/page-header";
import { ActivityChart } from "@/components/overview/activity-chart";
import { StatCard } from "@/components/overview/stat-card";
import { SearchList } from "@/components/searches/search-list";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/states/empty-state";
import { routes } from "@/config/routes";
import { buildActivitySeries } from "@/lib/activity";
import { formatMoney, formatNumber } from "@/lib/format";
import { getActivityCounts, getOverviewStats } from "@/server/overview/stats";
import { listRecentSearches } from "@/server/searches/queries";
import { requireWorkspace } from "@/server/workspaces/current";

export const metadata: Metadata = { title: "Overview" };

export default async function OverviewPage() {
  const { user, workspace } = await requireWorkspace();
  const now = new Date();
  const [stats, activity, searches] = await Promise.all([
    getOverviewStats(workspace.id, now),
    getActivityCounts(workspace.id, now),
    listRecentSearches(workspace.id, 5),
  ]);
  const points = buildActivitySeries(activity, now, 30);
  const firstName = user.name?.trim().split(/\s+/)[0];

  return (
    <Container className="flex flex-col gap-8 py-8">
      <PageHeader
        title={firstName ? `Welcome back, ${firstName}` : "Overview"}
        description={workspace.name}
      />

      <section aria-label="Key numbers" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Leads"
          icon={Users}
          value={formatNumber(stats.leads)}
          hint={
            <>
              <span className="num">{formatNumber(stats.leadsLast30)}</span> added in the last 30 days
            </>
          }
        />
        <StatCard
          label="Sites audited"
          icon={ScanSearch}
          value={formatNumber(stats.audited)}
          hint={stats.leads > 0 ? `${Math.round((stats.audited / stats.leads) * 100)}% of leads` : "Audits score each website"}
        />
        <StatCard
          label="Report views"
          icon={Eye}
          value={formatNumber(stats.reportViews)}
          hint="Prospects opening your audit reports"
        />
        <StatCard
          label="Revenue won"
          icon={CircleDollarSign}
          value={formatMoney(stats.revenueWonCents)}
          hint={
            <>
              <span className="num">{formatNumber(stats.dealsWon)}</span>{" "}
              {stats.dealsWon === 1 ? "deal" : "deals"} won
            </>
          }
        />
      </section>

      <section aria-labelledby="activity" className="flex flex-col gap-3">
        <h2 id="activity" className="text-sm font-medium">
          Activity, last 30 days
        </h2>
        <ActivityChart points={points} />
      </section>

      <section aria-labelledby="recent-searches" className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 id="recent-searches" className="text-sm font-medium">
            Recent searches
          </h2>
          {searches.length > 0 ? (
            <Link href={routes.searches} className="text-xs text-muted-foreground hover:text-foreground">
              View all
            </Link>
          ) : null}
        </div>
        {searches.length === 0 ? (
          <EmptyState
            icon={Radar}
            title="No searches yet"
            description="Searches you run show up here with their progress and results."
            action={
              <Button asChild variant="outline">
                <Link href={routes.newSearch}>Start a search</Link>
              </Button>
            }
          />
        ) : (
          <SearchList searches={searches} />
        )}
      </section>
    </Container>
  );
}
