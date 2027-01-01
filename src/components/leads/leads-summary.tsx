"use client";

import { Contact, Flame, GlobeOff, Users, type LucideIcon } from "lucide-react";
import { formatNumber } from "@/lib/format";
import type { LeadRow } from "@/lib/leads/types";
import type { LeadsViewState } from "@/lib/leads/view-state";
import { HOT_LEAD_SCORE } from "@/lib/score";
import { cn } from "@/lib/utils";

type QuickFilter = "all" | "hot" | "noWebsite" | "contact";

const isHot = (state: LeadsViewState) => state.minScore === HOT_LEAD_SCORE && state.maxScore === null;

/** Turns one quick filter on or off, leaving the others and every other filter alone. */
function toggle(state: LeadsViewState, filter: QuickFilter): LeadsViewState {
  switch (filter) {
    case "all":
      return { ...state, minScore: null, maxScore: null, website: "all", has: state.has.filter((h) => h !== "contact") };
    case "hot":
      return isHot(state) ? { ...state, minScore: null } : { ...state, minScore: HOT_LEAD_SCORE, maxScore: null };
    case "noWebsite":
      return { ...state, website: state.website === "none" ? "all" : "none" };
    case "contact":
      return {
        ...state,
        has: state.has.includes("contact") ? state.has.filter((h) => h !== "contact") : [...state.has, "contact"],
      };
  }
}

/**
 * Totals above the leads table that double as quick filters: every lead,
 * hot leads, leads with no website and leads with a contact found. Counts
 * cover every lead shown in the workspace, so they don't jump as filters
 * change; pressing one filters the table to it.
 */
export function LeadsSummary({
  rows,
  state,
  onChange,
}: {
  rows: LeadRow[];
  state: LeadsViewState;
  onChange: (next: LeadsViewState) => void;
}) {
  const counted = rows.filter(
    (r) =>
      (state.showOffNiche || !r.offNiche) &&
      (state.showChains || !r.chain) &&
      (!state.reachableOnly || r.reachStatus !== "none"),
  );
  const pressed: Record<QuickFilter, boolean> = {
    all: !isHot(state) && state.minScore === null && state.maxScore === null && state.website === "all" && !state.has.includes("contact"),
    hot: isHot(state),
    noWebsite: state.website === "none",
    contact: state.has.includes("contact"),
  };
  const items: { key: QuickFilter; label: string; icon: LucideIcon; count: number; tone: string }[] = [
    { key: "all", label: "All leads", icon: Users, count: counted.length, tone: "text-muted-foreground" },
    {
      key: "hot",
      label: "Hot leads",
      icon: Flame,
      count: counted.filter((r) => (r.opportunityScore ?? 0) >= HOT_LEAD_SCORE).length,
      tone: "text-danger",
    },
    { key: "noWebsite", label: "No website", icon: GlobeOff, count: counted.filter((r) => !r.website).length, tone: "text-brand" },
    { key: "contact", label: "Contacts found", icon: Contact, count: counted.filter((r) => r.contactFound).length, tone: "text-success" },
  ];

  return (
    <>
    <div role="group" aria-label="Quick filters" className="hidden grid-cols-2 gap-2 lg:grid md:grid">
      {items.map(({ key, label, icon: Icon, count, tone }) => (
        <button
          key={key}
          type="button"
          aria-pressed={pressed[key]}
          onClick={() => onChange(toggle(state, key))}
          className={cn(
            "flex min-h-11 items-center justify-between gap-2 rounded-lg border bg-card px-3 py-2.5 text-left transition-colors md:gap-3 md:px-3.5",
            "hover:bg-muted/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
            pressed[key] && "border-brand bg-brand-subtle/50 hover:bg-brand-subtle/70",
          )}
        >
          <span className="flex min-w-0 items-center gap-2">
            <Icon className={cn("size-4 shrink-0", tone)} aria-hidden="true" />
            <span className="truncate text-sm text-muted-foreground">{label}</span>
          </span>
          <span className="text-lg font-semibold tabular-nums">{formatNumber(count)}</span>
        </button>
      ))}
    </div>
    <div role="group" aria-label="Quick filters" className="flex gap-2 overflow-x-auto pb-1 md:hidden">
      {items.map(({ key, label, count }) => (
        <button key={key} type="button" aria-pressed={pressed[key]} onClick={() => onChange(toggle(state, key))} className={cn("inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full border bg-card px-3 text-sm font-medium", pressed[key] && "border-brand bg-brand-subtle/50")}>
          <span>{key === "all" ? "All" : key === "hot" ? "Hot" : label}</span><span className="num text-muted-foreground">{formatNumber(count)}</span>
        </button>
      ))}
    </div>
    </>
  );
}
