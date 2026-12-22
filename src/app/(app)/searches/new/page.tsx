import type { Metadata } from "next";
import { Container } from "@/components/layout/container";
import { PageHeader } from "@/components/layout/page-header";
import { SearchForm } from "@/components/searches/search-form";
import { requireWorkspace } from "@/server/workspaces/current";

export const metadata: Metadata = { title: "New search" };

export default async function NewSearchPage() {
  const { workspace } = await requireWorkspace();

  return (
    <Container className="flex max-w-2xl flex-col gap-8 py-8">
      <PageHeader
        title="New search"
        description="Scout finds local businesses that have a website, so you can audit and pitch them."
      />
      <div className="rounded-lg border bg-card p-6">
        <SearchForm defaults={{ niche: workspace.niche, location: workspace.city }} />
      </div>
    </Container>
  );
}
