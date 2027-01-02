"use client";

import { Mail, MessageCircle, Phone, Star } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { routes } from "@/config/routes";
import { formatNumber } from "@/lib/format";
import { leadCardActions, leadCardBadge } from "@/lib/leads/card";
import { dayCountLabel, type DayGroup } from "@/lib/leads/groups";
import type { LeadRow } from "@/lib/leads/types";
import type { ScoreTone } from "@/lib/score";
import { healthTone } from "@/lib/scores/website-health";
import { cn } from "@/lib/utils";
import { OpportunityCell } from "./opportunity-cell";
import { BusinessAvatar } from "./business-avatar";
import { SearchGroupHeader } from "./search-group-header";

type Selection = { selected: Record<string, boolean>; onToggle: (id: string, value: boolean) => void; selectionMode: boolean; onLongPress: () => void };

const healthDot: Record<ScoreTone, string> = { good: "bg-success", fair: "bg-warning", poor: "bg-danger" };

const actionIcons = { call: Phone, whatsapp: MessageCircle, email: Mail } as const;

/**
 * One business as a phone card, three short lines and the ways to reach it:
 * the name and one status; the Opportunity Score with website health (or
 * "No website"); category, city and rating. Below, up to three large
 * buttons (Call, WhatsApp, Email). The domain and the other contact icons
 * stay on the lead page.
 */
function LeadCard({ row, selected, onToggle, selectionMode, onLongPress }: { row: LeadRow } & Selection) {
  const badge = leadCardBadge(row);
  const actions = leadCardActions(row);
  const meta = [row.category, row.city].filter(Boolean).join(" · ");
  let pressTimer: number | undefined;
  const startPress = () => {
    pressTimer = window.setTimeout(() => {
      onLongPress();
      onToggle(row.id, !selected[row.id]);
    }, 550);
  };
  const endPress = () => {
    if (pressTimer !== undefined) window.clearTimeout(pressTimer);
  };
  return (
    <li
      data-lead-card=""
      data-return-id={row.id}
      data-state={selected[row.id] ? "selected" : undefined}
      className="group flex flex-col gap-3 rounded-xl border bg-card p-4 max-md:gap-2 max-md:p-3 data-[state=selected]:border-brand/40 data-[state=selected]:bg-brand/5"
      onPointerDown={selectionMode ? undefined : startPress}
      onPointerUp={selectionMode ? undefined : endPress}
      onPointerCancel={selectionMode ? undefined : endPress}
      onContextMenu={(event) => { if (!selectionMode) event.preventDefault(); }}
    >
      <div className="flex min-w-0 gap-3">
        <label className={cn("-m-2.5 flex size-11 shrink-0 items-center justify-center", !selectionMode && "max-md:hidden")}>
          <Checkbox
            aria-label={`Select ${row.name}`}
            checked={Boolean(selected[row.id])}
            onCheckedChange={(value) => onToggle(row.id, value === true)}
            className="size-5"
          />
        </label>
        <BusinessAvatar name={row.name} domain={row.domain} />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex min-w-0 items-center gap-2">
            <Link href={routes.lead(row.id)} className="inline-flex min-h-12 min-w-0 truncate text-base font-medium hover:underline focus-visible:underline max-md:min-h-10">
              {row.name}
            </Link>
            {row.category ? <span className="min-w-0 truncate text-xs text-muted-foreground">{row.category}</span> : null}
          </div>
          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
            <OpportunityCell leadId={row.id} name={row.name} hasWebsite={Boolean(row.website)} scannable={row.scannable} score={row.opportunityScore} status={row.scanStatus} />
            {badge ? <Badge variant={badge.tone === "success" ? "secondary" : "outline"} className={cn("rounded-full px-2 py-0.5 text-[11px]", badge.tone === "success" ? "bg-success/10 text-success" : "text-muted-foreground")}>{badge.label}</Badge> : null}
            {!row.website ? (
              <>
                <span className="rounded-full bg-brand/10 px-2 py-0.5 text-[11px] font-medium text-brand">No website</span>
              </>
            ) : row.health !== null ? (
              <>
                <span aria-hidden="true" className="text-muted-foreground">·</span>
                <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                  <span className={cn("size-2 rounded-full", healthDot[healthTone(row.health)])} aria-hidden="true" />
                  Health <span className="num font-medium text-foreground">{row.health}</span>
                </span>
              </>
            ) : null}
          </div>
          {meta || row.rating !== null ? (
            <p className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground max-md:hidden">
              {meta ? <span className="truncate">{meta}</span> : null}
              {row.rating !== null ? (
                <span className="inline-flex shrink-0 items-center gap-1 tabular-nums">
                  <Star className="size-3 fill-warning text-warning" aria-hidden="true" />
                  {row.rating.toFixed(1)}
                  {row.reviewCount !== null ? ` (${formatNumber(row.reviewCount)})` : null}
                </span>
              ) : null}
            </p>
          ) : null}
        </div>
      </div>
      {actions.length > 0 ? (
        <div className={cn("grid gap-2", actions.length === 1 ? "grid-cols-1" : actions.length === 2 ? "grid-cols-2" : "grid-cols-3")}>
          {actions.map((action) => {
            const Icon = actionIcons[action.kind];
            return (
              <Button key={action.kind} asChild variant="outline" className="h-11 max-md:h-10">
                <a
                  href={action.href}
                  aria-label={`${action.label} ${row.name}`}
                  {...(action.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                >
                  <Icon aria-hidden="true" />
                  {action.label}
                </a>
              </Button>
            );
          })}
        </div>
      ) : null}
    </li>
  );
}

/**
 * The leads table on phones: one card per business, in the table's sort
 * order, with the same selection.
 */
export function LeadCardList({ rows, selected, onToggle, selectionMode, onLongPress }: { rows: LeadRow[] } & Selection) {
  return (
    <ul className="stagger-in flex flex-col gap-3" aria-label={`Leads, ${rows.length} shown`}>
      {rows.map((row) => (
        <LeadCard key={row.id} row={row} selected={selected} onToggle={onToggle} selectionMode={selectionMode} onLongPress={onLongPress} />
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
  selectionMode,
  onLongPress,
}: {
  days: DayGroup<LeadRow>[];
  collapsed: Record<string, boolean>;
  onToggleGroup: (key: string) => void;
} & Selection) {
  return (
    <div className="flex flex-col gap-10">
      {days.map((day) => (
        <section key={day.key} aria-label={`${day.label}, ${dayCountLabel(day)}`} className="flex flex-col gap-3">
          <h2 className="sticky top-[calc(3.5rem+env(safe-area-inset-top))] z-[5] -mx-1 flex h-10 items-center gap-2 border-b border-foreground/15 bg-background px-1 md:top-12">
            <span className="text-sm font-semibold tracking-tight text-foreground">{shortDayLabel(day.key)}</span>
            <span className="text-[13px] font-normal text-muted-foreground tabular-nums">{dayCountLabel(day)}</span>
          </h2>
          {day.searches.map((group) => {
            const listId = `cards-${group.key.replace(/[^\w-]/g, "-")}`;
            const folded = Boolean(collapsed[group.key]);
            return (
              <div key={group.key} className="flex flex-col gap-3">
                <div className="rounded-none bg-transparent px-0 py-0 text-sm md:rounded-lg md:bg-muted/40 md:px-4 md:py-3">
                  <SearchGroupHeader group={group} collapsed={folded} onToggle={() => onToggleGroup(group.key)} controls={listId} />
                </div>
                <ul id={listId} hidden={folded} className="stagger-in flex flex-col gap-3" aria-label={`Leads from ${group.niche ? `${group.niche} in ${group.location}` : "no search"}`}>
                  {group.items.map((row) => (
                    <LeadCard key={row.id} row={row} selected={selected} onToggle={onToggle} selectionMode={selectionMode} onLongPress={onLongPress} />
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

function shortDayLabel(key: string) {
  return new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${key}T12:00:00Z`));
}
