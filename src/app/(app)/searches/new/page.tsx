import type { Metadata } from "next";
import { Container } from "@/components/layout/container";
import { PageHeader } from "@/components/layout/page-header";
import { PageTrail } from "@/components/navigation/page-trail";
import { SearchForm } from "@/components/searches/search-form";
import { routes } from "@/config/routes";
import { requireWorkspace } from "@/server/workspaces/current";

export const metadata: Metadata = { title: "New search" };

export default async function NewSearchPage() {
  const { workspace } = await requireWorkspace();

  return (
    <Container size="sm" className="flex flex-col gap-8 py-8">
      <div className="flex flex-col gap-4">
        <PageTrail
          back={{ href: routes.searches, label: "Searches" }}
          crumbs={[{ label: "Searches", href: routes.searches }, { label: "New search" }]}
        />
        <PageHeader help="searches"
          title="New search"
          description="Scout finds local businesses that have a website, so you can audit and pitch them."
        />
      </div>
      <div className="rounded-lg border bg-card p-6">
        <SearchForm defaults={{ niche: workspace.niche, location: workspace.city }} />
      </div>
    </Container>
  );
}
