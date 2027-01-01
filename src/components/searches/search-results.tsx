import { ExternalLink, Star } from "lucide-react";
import Link from "next/link";
import { ReachIcons } from "@/components/leads/how-to-reach";
import { NoWebsiteBadge } from "@/components/leads/no-website-badge";
import { ScanStatusCell } from "@/components/scans/scan-status-cell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { routes } from "@/config/routes";
import { formatNumber } from "@/lib/format";
import type { SearchResultRow } from "@/server/searches/queries";

const VIA_LABEL: Record<string, string> = {
  maps: "Google Maps",
  search: "Web",
  osm: "OpenStreetMap",
  places: "Google Places",
};

/** The businesses a search found, nearest first. */
export function SearchResults({ results }: { results: SearchResultRow[] }) {
  return (
    <div className="overflow-hidden rounded-lg border">
      <div className="divide-y md:hidden">
        {results.map((row) => <SearchResultCard key={row.leadId} row={row} />)}
      </div>
      <div className="overflow-x-auto">
        <table className="search-results-desktop-table w-full min-w-[54rem] text-sm">
          <caption className="sr-only">Businesses found, nearest first</caption>
          <thead className="border-b bg-muted/40 text-left text-xs text-muted-foreground">
            <tr>
              <th scope="col" className="px-4 py-2.5 font-medium">
                Business
              </th>
              <th scope="col" className="px-4 py-2.5 font-medium">
                Opportunity
              </th>
              <th scope="col" className="px-4 py-2.5 font-medium">
                Category
              </th>
              <th scope="col" className="px-4 py-2.5 font-medium whitespace-nowrap">
                How to reach
              </th>
              <th scope="col" className="px-4 py-2.5 text-right font-medium">
                Rating
              </th>
              <th scope="col" className="px-4 py-2.5 text-right font-medium">
                Distance
              </th>
              <th scope="col" className="px-4 py-2.5 font-medium">
                Found on
              </th>
            </tr>
          </thead>
          <tbody className="stagger-in divide-y">
            {results.map((row) => (
              <tr key={row.leadId} className="transition-colors hover:bg-muted/30">
                {/* Both links are 24px tall, the minimum touch target in WCAG 2.5.8. */}
                <td className="max-w-72 px-4 py-2">
                  <Link href={routes.lead(row.leadId)} className="block truncate leading-6 font-medium hover:underline">
                    {row.name}
                  </Link>
                  {row.website ? (
                    <a
                      href={row.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-6 max-w-full items-center gap-1 truncate text-xs text-muted-foreground hover:text-foreground hover:underline"
                    >
                      <span className="truncate">{row.domain}</span>
                      <ExternalLink className="size-3 shrink-0" aria-hidden="true" />
                      <span className="sr-only">(opens in a new tab)</span>
                    </a>
                  ) : (
                    <NoWebsiteBadge className="mt-0.5" />
                  )}
                  {row.chain ? <p className="text-xs text-muted-foreground">{row.chain} branch, unlocks free</p> : null}
                </td>
                <td className="px-4 py-3 whitespace-nowrap">
                  <ScanStatusCell
                    leadId={row.leadId}
                    hasWebsite={Boolean(row.website)}
                    scannable={row.scannable}
                    score={row.opportunityScore}
                    status={row.scanStatus}
                  />
                </td>
                <td className="px-4 py-3 text-muted-foreground">{row.category ?? "—"}</td>
                <td className="px-4 py-3 whitespace-nowrap">
                  <ReachIcons channels={row.reach} status={row.reachStatus} />
                </td>
                <td className="px-4 py-3 text-right whitespace-nowrap">
                  {row.rating !== null ? (
                    <span className="inline-flex items-center gap-1">
                      <Star className="size-3.5 fill-warning text-warning" aria-hidden="true" />
                      <span className="num">{row.rating.toFixed(1)}</span>
                      {row.reviewCount !== null ? (
                        <span className="num text-xs text-muted-foreground">({formatNumber(row.reviewCount)})</span>
                      ) : null}
                    </span>
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </td>
                <td className="num px-4 py-3 text-right whitespace-nowrap text-muted-foreground">
                  {row.distanceKm !== null ? `${row.distanceKm.toFixed(1)} km` : "—"}
                </td>
                <td className="px-4 py-3">
                  <Badge variant="outline" className="font-normal">
                    {VIA_LABEL[row.via] ?? row.via}
                  </Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {results.some((row) => row.via === "osm") ? (
        <p className="border-t px-4 py-2 text-xs text-muted-foreground">
          Some listings ©{" "}
          <a
            href="https://www.openstreetmap.org/copyright"
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-2 hover:text-foreground"
          >
            OpenStreetMap contributors
          </a>
          , available under the Open Database License.
        </p>
      ) : null}
    </div>
  );
}

function SearchResultCard({ row }: { row: SearchResultRow }) {
  const scanned = row.scanStatus === "completed" || (row.opportunityScore !== null && !row.website);
  const canScan = Boolean(row.website && row.scannable);
  const hasPrimaryAction = scanned || !canScan || row.scanStatus === "queued" || row.scanStatus === "running";
  return (
    <article className="flex min-w-0 flex-col gap-3 p-4" data-search-result-card="">
      <div className="flex min-w-0 items-start justify-between gap-3">
        <div className="min-w-0">
          <Link href={routes.lead(row.leadId)} className="block truncate text-base font-medium hover:underline">{row.name}</Link>
          {row.website ? (
            <a href={row.website} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex max-w-full items-center gap-1 truncate text-sm text-muted-foreground hover:underline">
              <span className="truncate">{row.domain}</span><ExternalLink className="size-3 shrink-0" aria-hidden="true" />
            </a>
          ) : <NoWebsiteBadge className="mt-1" />}
        </div>
        {row.rating !== null ? <span className="inline-flex shrink-0 items-center gap-1 text-sm"><Star className="size-3.5 fill-warning text-warning" aria-hidden="true" />{row.rating.toFixed(1)}</span> : null}
      </div>
      <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        {row.opportunityScore !== null ? <Badge variant="secondary">Opportunity <span className="num">{row.opportunityScore}</span></Badge> : <Badge variant="outline">Not scanned</Badge>}
        {row.category ? <span>{row.category}</span> : null}
        <ReachIcons channels={row.reach} status={row.reachStatus} />
      </div>
      {row.chain ? <p className="text-xs text-muted-foreground">{row.chain} branch, unlocks free</p> : null}
      <div className="w-full [&_button]:w-full">
        {hasPrimaryAction ? (
          <Button asChild className="w-full" variant="outline"><Link href={routes.lead(row.leadId)}>View</Link></Button>
        ) : (
          <ScanStatusCell leadId={row.leadId} hasWebsite={Boolean(row.website)} scannable={row.scannable} score={row.opportunityScore} status={row.scanStatus} />
        )}
      </div>
    </article>
  );
}
