import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { ReturnPosition } from "@/components/navigation/return-position";
import { SearchStatusBadge } from "@/components/searches/search-status-badge";
import { routes } from "@/config/routes";
import type { Search } from "@/db/schema/searches";
import { formatNumber, formatRelativeTime } from "@/lib/format";
import { radiusLabel } from "@/config/search";

/** Bordered list of searches linking to each search. */
export function SearchList({ searches }: { searches: Search[] }) {
  return (
    <ul className="stagger-in divide-y rounded-lg border">
      <ReturnPosition list="searches" />
      {searches.map((search) => (
        <li key={search.id} data-return-id={search.id}>
          <Link
            href={routes.search(search.id)}
            className="flex items-center gap-4 px-4 py-3 transition-colors hover:bg-muted/50 focus-visible:bg-muted/50 focus-visible:outline-none"
          >
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-sm font-medium">
                {search.niche} in {search.location}
              </span>
              <span className="text-xs text-muted-foreground">
                {formatRelativeTime(search.createdAt)} · {radiusLabel(search.radiusKm)} ·{" "}
                <span className="num">{formatNumber(search.resultCount)}</span> found
              </span>
            </div>
            <SearchStatusBadge status={search.status} />
            <ChevronRight className="size-4 text-muted-foreground" aria-hidden="true" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
