import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { routes } from "@/config/routes";
import type { SearchGroup } from "@/lib/leads/groups";
import { cn } from "@/lib/utils";

/**
 * The header of one search on the Leads page: what was searched, where, at
 * what time and how many leads it holds, with a button that folds its leads
 * away and a link to the search itself.
 */
export function SearchGroupHeader({
  group,
  collapsed,
  onToggle,
  controls,
}: {
  group: SearchGroup<unknown>;
  collapsed: boolean;
  onToggle: () => void;
  /** Id of the element holding this search's leads. */
  controls: string;
}) {
  const count = group.items.length;
  const title = group.niche ? `${group.niche} in ${group.location}` : "Added without a search";
  return (
    <div className="flex min-w-0 flex-nowrap items-center gap-2 max-md:gap-1.5">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={!collapsed}
        aria-controls={controls}
        className="-ml-1 inline-flex min-w-0 items-center gap-1.5 rounded-sm px-1 py-0.5 text-left font-medium text-foreground hover:text-brand focus-visible:outline-2 focus-visible:outline-ring"
      >
        <ChevronDown className={cn("size-4 shrink-0 transition-transform", collapsed && "-rotate-90")} aria-hidden="true" />
        <span className="truncate">{title}</span>
      </button>
      <span className="min-w-0 truncate text-xs text-muted-foreground">
        <span className="tabular-nums max-md:hidden" data-search-time="">{group.time}<span aria-hidden="true"> · </span></span>
        <span className="tabular-nums">{count}</span> {count === 1 ? "lead" : "leads"}
        {group.alsoFoundEarlier > 0 ? (
          <span className="max-md:hidden">
            <span aria-hidden="true"> · </span>
            <span className="tabular-nums">{group.alsoFoundEarlier}</span> also found by an earlier search
          </span>
        ) : null}
      </span>
      {group.searchId ? (
        <Link
          href={routes.search(group.searchId)}
          className="ml-auto text-xs font-medium text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
        >
          <span className="max-md:hidden">Open search</span><span className="md:hidden">Open</span><span className="sr-only">: {title}</span>
        </Link>
      ) : null}
    </div>
  );
}
