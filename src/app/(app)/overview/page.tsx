import { ChevronRight, Radar } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/layout/container";
import { PageHeader } from "@/components/layout/page-header";
import { SearchStatusBadge } from "@/components/searches/search-status-badge";
import { EmptyState } from "@/components/states/empty-state";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { routes } from "@/config/routes";
import { formatNumber, formatRelativeTime } from "@/lib/format";
import { getCreditBalance } from "@/server/credits/ledger";
import { listRecentSearches } from "@/server/searches/queries";
import { requireWorkspace } from "@/server/workspaces/current";

export const metadata: Metadata = { title: "Overview" };

export default async function OverviewPage() {
  const { user, workspace } = await requireWorkspace();
  const [credits, searches] = await Promise.all([
    getCreditBalance(workspace.id),
    listRecentSearches(workspace.id),
  ]);
  const firstName = user.name?.split(" ")[0];

  return (
    <Container className="flex flex-col gap-8 py-8">
      <PageHeader
        title={firstName ? `Welcome, ${firstName}` : "Welcome"}
        description={workspace.name}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader>
            <CardDescription>Lead credits</CardDescription>
            <CardTitle className="num text-2xl">{formatNumber(credits)}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            One credit unlocks one lead.
          </CardContent>
        </Card>
      </div>

      <section aria-labelledby="recent-searches" className="flex flex-col gap-3">
        <h2 id="recent-searches" className="text-sm font-medium">
          Recent searches
        </h2>
        {searches.length === 0 ? (
          <EmptyState
            icon={Radar}
            title="No searches yet"
            description="Searches you run show up here with their progress and results."
          />
        ) : (
          <ul className="divide-y rounded-lg border">
            {searches.map((search) => (
              <li key={search.id}>
                <Link
                  href={routes.search(search.id)}
                  className="flex items-center gap-4 px-4 py-3 transition-colors hover:bg-muted/50 focus-visible:bg-muted/50 focus-visible:outline-none"
                >
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-sm font-medium">
                      {search.niche} in {search.location}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {formatRelativeTime(search.createdAt)} ·{" "}
                      <span className="num">{search.resultCount}</span> found
                    </span>
                  </div>
                  <SearchStatusBadge status={search.status} />
                  <ChevronRight className="size-4 text-muted-foreground" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </Container>
  );
}
