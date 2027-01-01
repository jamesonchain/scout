import { Plus, Radar } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/layout/container";
import { PageHeader } from "@/components/layout/page-header";
import { SearchList } from "@/components/searches/search-list";
import { EmptyState } from "@/components/states/empty-state";
import { Button } from "@/components/ui/button";
import { routes } from "@/config/routes";
import { listRecentSearches } from "@/server/searches/queries";
import { requireWorkspace } from "@/server/workspaces/current";
import { getRequestCreditSummary } from "@/server/credits/ledger";
import { LowCreditsBanner } from "@/components/billing/low-credits-banner";

export const metadata: Metadata = { title: "Searches" };

export default async function SearchesPage() {
  const { workspace } = await requireWorkspace();
  const [searches, credits] = await Promise.all([listRecentSearches(workspace.id, 100), getRequestCreditSummary(workspace.id)]);

  return (
    <Container className="flex flex-col gap-8 py-8">
      <PageHeader help="searches"
        title="Searches"
        description="Every discovery run in this workspace, newest first."
        actions={
          <Button asChild>
            <Link href={routes.newSearch}>
              <Plus aria-hidden="true" />
              New search
            </Link>
          </Button>
        }
      />
      <LowCreditsBanner balance={credits.balance} />
      {searches.length === 0 ? (
        <EmptyState
          icon={Radar}
          illustration="search"
          title="No searches yet"
          festive={{
            title: "No searches yet this season",
            description: "Run your first search to find local businesses by niche and city, and start the new year with leads.",
          }}
          description="Searches find local businesses by niche and city. They show up here with their progress and results."
          action={
            <Button asChild variant="brand">
              <Link href={routes.newSearch}>Run your first search</Link>
            </Button>
          }
        />
      ) : (
        <SearchList searches={searches} />
      )}
    </Container>
  );
}
