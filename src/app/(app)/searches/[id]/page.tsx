import { AlertTriangle, Clock, MapPin, Radar, Timer } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container } from "@/components/layout/container";
import { MAX_BULK_SCAN } from "@/config/scan";
import { PageHeader } from "@/components/layout/page-header";
import { PageTrail } from "@/components/navigation/page-trail";
import { LoadMoreButton } from "@/components/searches/load-more-button";
import { RerunSearchButton } from "@/components/searches/rerun-search-button";
import { SearchProgress } from "@/components/searches/search-progress";
import { ScanLeadButton } from "@/components/scans/scan-lead-button";
import { ScanWatcher } from "@/components/scans/scan-watcher";
import { SearchResults } from "@/components/searches/search-results";
import { SearchStatusBadge } from "@/components/searches/search-status-badge";
import { EmptyState } from "@/components/states/empty-state";
import { Button } from "@/components/ui/button";
import { routes } from "@/config/routes";
import { creditCostLabel, scanCreditCost } from "@/lib/credits/scan-cost";
import { WHOLE_AREA_KM } from "@/config/search";
import { formatNumber, formatRelativeTime } from "@/lib/format";
import { isStalled, isTerminal } from "@/lib/search-progress";
import { getSearch, listSearchResults } from "@/server/searches/queries";
import { rescueQueuedScan } from "@/server/scan/rescue";
import { rescueQueuedSearch } from "@/server/searches/rescue";
import { requireWorkspace } from "@/server/workspaces/current";

export const metadata: Metadata = { title: "Search" };

export default async function SearchPage({ params }: PageProps<"/searches/[id]">) {
  const { id } = await params;
  const { workspace } = await requireWorkspace();
  const found = await getSearch(workspace.id, id);
  if (!found) notFound();
  const rescued = found.status === "queued" && (await rescueQueuedSearch(found.id));
  const search = rescued ? { ...found, status: "running" as const, progress: 1, progressMessage: "Starting" } : found;

  const finished = isTerminal(search.status);
  const stalled = isStalled(search);
  const results = search.status === "completed" ? await listSearchResults(workspace.id, search.id) : [];
  const scanning = results.filter((r) => r.scanStatus === "queued" || r.scanStatus === "running");
  // Run a scan the job runner never picked up; the claim checks its age. One
  // per render keeps Context.dev calls serial.
  const queued = scanning.find((r) => r.scanStatus === "queued" && r.scanId);
  if (queued?.scanId) await rescueQueuedScan(queued.scanId, workspace.id);
  const unscanned = results.filter((r) => r.website && (r.scanStatus === null || r.scanStatus === "failed"));

  return (
    <Container className="flex flex-col gap-8 py-8">
      <PageTrail
        className="-mb-4"
        back={{ href: routes.searches, label: "Searches" }}
        crumbs={[{ label: "Searches", href: routes.searches }, { label: `${search.niche} in ${search.location}` }]}
      />
      <PageHeader
        title={`${search.niche} in ${search.location}`}
        description={
          <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="size-3.5" aria-hidden="true" />
              {search.radiusKm === WHOLE_AREA_KM ? "Whole area" : <>Within <span className="num">{search.radiusKm}</span> km</>}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="size-3.5" aria-hidden="true" />
              Started {formatRelativeTime(search.createdAt)}
            </span>
          </span>
        }
        actions={
          <div className="flex items-center gap-2">
            <SearchStatusBadge status={search.status} />
            {finished ? <RerunSearchButton searchId={search.id} variant="outline" size="sm" /> : null}
          </div>
        }
      />

      {!finished && !stalled ? (
        <SearchProgress
          searchId={search.id}
          initial={{
            status: search.status,
            progress: search.progress,
            message: search.progressMessage,
            resultCount: search.resultCount,
            error: search.error,
          }}
        />
      ) : null}

      {stalled ? (
        <EmptyState
          icon={Timer}
          title="This search stalled"
          description="It stopped making progress before it finished. Run it again to start over."
          action={<RerunSearchButton searchId={search.id} />}
        />
      ) : null}

      {search.status === "failed" ? (
        <EmptyState
          icon={AlertTriangle}
          title="This search failed"
          description={search.error ?? "Discovery stopped before it finished. Run it again to retry."}
          action={<RerunSearchButton searchId={search.id} />}
        />
      ) : null}

      {search.status === "completed" && results.length === 0 ? (
        <EmptyState
          icon={Radar}
          title="No businesses found"
          description="Nothing in this niche turned up here. Try the whole area, a nearby city or a broader niche."
          action={
            <Button asChild variant="outline">
              <Link href={routes.newSearch}>New search</Link>
            </Button>
          }
        />
      ) : null}

      {results.length > 0 ? (
        <section aria-labelledby="results-heading" className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="results-heading" className="text-sm text-muted-foreground">
              <span className="num font-medium text-foreground">{formatNumber(results.length)}</span>{" "}
              {results.length === 1 ? "business" : "businesses"}, nearest first
            </h2>
            {unscanned.length > 0 ? (
              <div className="flex items-center gap-3">
                <span id="scan-all-cost" className="text-xs text-muted-foreground">
                  {creditCostLabel(scanCreditCost(unscanned.slice(0, MAX_BULK_SCAN)))}
                </span>
                <ScanLeadButton leadIds={unscanned.slice(0, MAX_BULK_SCAN).map((r) => r.leadId)} aria-describedby="scan-all-cost">
                  Scan {unscanned.length > MAX_BULK_SCAN ? `next ${MAX_BULK_SCAN}` : unscanned.length === 1 ? "1 site" : `all ${unscanned.length}`}
                </ScanLeadButton>
              </div>
            ) : null}
          </div>
          <SearchResults results={results} />
          {search.status === "completed" && search.tilesTotal !== null && search.tilesDone < search.tilesTotal ? (
            <LoadMoreButton searchId={search.id} tilesLeft={search.tilesTotal - search.tilesDone} />
          ) : null}
          <ScanWatcher active={scanning.length > 0} />
        </section>
      ) : null}
    </Container>
  );
}
