"use client";

import { Phone, Star } from "lucide-react";
import Link from "next/link";
import { Checkbox } from "@/components/ui/checkbox";
import { routes } from "@/config/routes";
import { formatNumber } from "@/lib/format";
import type { LeadRow } from "@/lib/leads/types";
import { ReachIcons } from "./how-to-reach";
import { LeadFlags } from "./lead-flags";
import { OpportunityCell } from "./opportunity-cell";

/**
 * The leads table on phones: one card per business, in the table's sort
 * order, with the same selection. The name, flags and score lead; category,
 * city, rating and a tap to call phone sit underneath.
 */
export function LeadCardList({
  rows,
  selected,
  onToggle,
}: {
  rows: LeadRow[];
  selected: Record<string, boolean>;
  onToggle: (id: string, value: boolean) => void;
}) {
  return (
    <ul className="flex flex-col divide-y rounded-lg border" aria-label={`Leads, ${rows.length} shown`}>
      {rows.map((row) => (
        <li key={row.id} data-state={selected[row.id] ? "selected" : undefined} className="group flex gap-3 px-3 py-3.5 data-[state=selected]:bg-brand/5">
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
      ))}
    </ul>
  );
}
