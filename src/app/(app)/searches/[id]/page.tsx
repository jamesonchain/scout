import { Clock, MapPin, Radar } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Container } from "@/components/layout/container";
import { PageHeader } from "@/components/layout/page-header";
import { SearchStatusBadge } from "@/components/searches/search-status-badge";
import { EmptyState } from "@/components/states/empty-state";
import { formatNumber, formatRelativeTime } from "@/lib/format";
import { getSearch } from "@/server/searches/queries";
import { requireWorkspace } from "@/server/workspaces/current";

export const metadata: Metadata = { title: "Search" };

export default async function SearchPage({ params }: PageProps<"/searches/[id]">) {
  const { id } = await params;
  const { workspace } = await requireWorkspace();
  const search = await getSearch(workspace.id, id);
  if (!search) notFound();

  const active = search.status === "queued" || search.status === "running";

  return (
    <Container className="flex flex-col gap-8 py-8">
      <PageHeader
        title={`${search.niche} in ${search.location}`}
        description={
          <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="size-3.5" aria-hidden="true" />
              Within <span className="num">{search.radiusKm}</span> km
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="size-3.5" aria-hidden="true" />
              Started {formatRelativeTime(search.createdAt)}
            </span>
          </span>
        }
        actions={<SearchStatusBadge status={search.status} />}
      />

      {active ? (
        <section aria-label="Progress" className="flex flex-col gap-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">{search.progressMessage ?? "Working"}</span>
            <span className="num text-muted-foreground">{search.progress}%</span>
          </div>
          <div
            className="h-1.5 overflow-hidden rounded-full bg-muted"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={search.progress}
          >
            <div
              className="h-full rounded-full bg-brand transition-[width] duration-500"
              style={{ width: `${Math.max(2, search.progress)}%` }}
            />
          </div>
        </section>
      ) : null}

      {search.status === "failed" ? (
        <EmptyState
          icon={Radar}
          title="This search failed"
          description={search.error ?? "Discovery stopped before it finished. Start the search again."}
        />
      ) : search.resultCount === 0 ? (
        <EmptyState
          icon={Radar}
          title={active ? "Looking for businesses" : "No businesses found"}
          description={
            active
              ? `Scout is searching for ${search.niche.toLowerCase()} near ${search.location}. Results appear here as they are found.`
              : "Try a wider radius or a nearby city."
          }
        />
      ) : (
        <p className="text-sm text-muted-foreground">
          <span className="num text-foreground">{formatNumber(search.resultCount)}</span> businesses
          found.
        </p>
      )}
    </Container>
  );
}
