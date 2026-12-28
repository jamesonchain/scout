"use client";

import { Phone, Star } from "lucide-react";
import Link from "next/link";
import { Checkbox } from "@/components/ui/checkbox";
import { routes } from "@/config/routes";
import { formatNumber } from "@/lib/format";
import type { DayGroup } from "@/lib/leads/groups";
import type { LeadRow } from "@/lib/leads/types";
import { ReachIcons } from "./how-to-reach";
import { LeadFlags } from "./lead-flags";
import { OpportunityCell } from "./opportunity-cell";
import { SearchGroupHeader } from "./search-group-header";

type Selection = { selected: Record<string, boolean>; onToggle: (id: string, value: boolean) => void };

/** One business as a card: name, flags and score first; category, city, rating and a tap to call phone underneath. */
function LeadCard({ row, selected, onToggle }: { row: LeadRow } & Selection) {
  return (
    <li data-state={selected[row.id] ? "selected" : undefined} className="group flex gap-3 px-3 py-3.5 data-[state=selected]:bg-brand/5">
      <Checkbox
        aria-label={`Select ${row.name}`}
        checked={Boolean(selected[row.id])}
        onCheckedChange={(value) => onToggle(row.id, value === true)}
        className="mt-0.5"
      />
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="flex min-w-0 items-center gap-2">
            <Link href={routes.lead(row.id)} className="truncate font-medium hover:underline focus-visible:underline">
              {row.name}
            </Link>
            <LeadFlags noWebsite={!row.website} contactFound={row.contactFound} offNiche={row.offNiche} chain={row.chain} category={row.category} />
          </span>
          <span className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
            <span className="truncate">{row.website ? row.domain : "No website"}</span>
            <span aria-hidden="true">·</span>
            <ReachIcons channels={row.reach} status={row.reachStatus} />
          </span>
        </div>
        <OpportunityCell leadId={row.id} name={row.name} hasWebsite={Boolean(row.website)} score={row.opportunityScore} status={row.scanStatus} />
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          {row.category || row.city ? <span className="truncate">{[row.category, row.city].filter(Boolean).join(" · ")}</span> : null}
          {row.rating !== null ? (
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Star className="size-3 fill-warning text-warning" aria-hidden="true" />
              {row.rating.toFixed(1)}
              {row.reviewCount !== null ? ` (${formatNumber(row.reviewCount)})` : null}
            </span>
          ) : null}
          {row.phone ? (
            <a href={`tel:${row.phone.replace(/[^\d+]/g, "")}`} className="inline-flex min-h-6 items-center gap-1 tabular-nums text-foreground hover:underline">
              <Phone className="size-3" aria-hidden="true" />
              {row.phone}
            </a>
          ) : null}
        </div>
      </div>
    </li>
  );
}

/**
 * The leads table on phones: one card per business, in the table's sort
 * order, with the same selection.
 */
export function LeadCardList({ rows, selected, onToggle }: { rows: LeadRow[] } & Selection) {
  return (
    <ul className="flex flex-col divide-y rounded-lg border" aria-label={`Leads, ${rows.length} shown`}>
      {rows.map((row) => (
        <LeadCard key={row.id} row={row} selected={selected} onToggle={onToggle} />
      ))}
    </ul>
  );
}

/**
 * The phone version of the grouped table: a sticky heading for each day,
 * then each search with its header and its own list of cards, folding away
 * like the table's sections.
 */
export function GroupedLeadCardList({
  days,
  collapsed,
  onToggleGroup,
  selected,
  onToggle,
}: {
  days: DayGroup<LeadRow>[];
  collapsed: Record<string, boolean>;
  onToggleGroup: (key: string) => void;
} & Selection) {
  return (
    <div className="flex flex-col gap-4">
      {days.map((day) => (
        <section key={day.key} aria-label={`${day.label}, ${day.count} ${day.count === 1 ? "lead" : "leads"}`} className="flex flex-col gap-3">
          <h2 className="sticky top-12 z-[5] -mx-1 bg-background/95 px-1 py-2 text-xs font-semibold tracking-wide uppercase backdrop-blur">
            {day.label}
            <span className="ml-2 font-normal tracking-normal text-muted-foreground normal-case">
              <span className="tabular-nums">{day.count}</span> {day.count === 1 ? "lead" : "leads"}
            </span>
          </h2>
          {day.searches.map((group) => {
            const listId = `cards-${group.key.replace(/[^\w-]/g, "-")}`;
            const folded = Boolean(collapsed[group.key]);
            return (
              <div key={group.key} className="overflow-hidden rounded-lg border">
                <div className="bg-muted/30 px-3 py-2.5 text-sm">
                  <SearchGroupHeader group={group} collapsed={folded} onToggle={() => onToggleGroup(group.key)} controls={listId} />
                </div>
                <ul id={listId} hidden={folded} className="flex flex-col divide-y border-t" aria-label={`Leads from ${group.niche ? `${group.niche} in ${group.location}` : "no search"}`}>
                  {group.items.map((row) => (
                    <LeadCard key={row.id} row={row} selected={selected} onToggle={onToggle} />
                  ))}
                </ul>
              </div>
            );
          })}
        </section>
      ))}
    </div>
  );
}
