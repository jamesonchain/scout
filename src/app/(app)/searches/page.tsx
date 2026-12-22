import { Radar } from "lucide-react";
import type { Metadata } from "next";
import { Container } from "@/components/layout/container";
import { PageHeader } from "@/components/layout/page-header";
import { SearchList } from "@/components/searches/search-list";
import { EmptyState } from "@/components/states/empty-state";
import { listRecentSearches } from "@/server/searches/queries";
import { requireWorkspace } from "@/server/workspaces/current";

export const metadata: Metadata = { title: "Searches" };

export default async function SearchesPage() {
  const { workspace } = await requireWorkspace();
  const searches = await listRecentSearches(workspace.id, 100);

  return (
    <Container className="flex flex-col gap-8 py-8">
      <PageHeader
        title="Searches"
        description="Every discovery run in this workspace, newest first."
      />
      {searches.length === 0 ? (
        <EmptyState
          icon={Radar}
          title="No searches yet"
          description="Searches find local businesses by niche and city. They show up here with their progress and results."
        />
      ) : (
        <SearchList searches={searches} />
      )}
    </Container>
  );
}
