import { z } from "zod";
import type { LeadRow } from "./types";

/** Columns of the leads table, in display order. */
export const LEAD_COLUMNS = [
  "name",
  "opportunityScore",
  "category",
  "city",
  "rating",
  "reviewCount",
  "phone",
  "email",
  "search",
  "createdAt",
] as const;
export type LeadColumnId = (typeof LEAD_COLUMNS)[number];

export const LEAD_COLUMN_LABELS: Record<LeadColumnId, string> = {
  name: "Business",
  opportunityScore: "Opportunity",
  category: "Category",
  city: "City",
  rating: "Rating",
  reviewCount: "Reviews",
  phone: "Phone",
  email: "Email",
  search: "Found by",
  createdAt: "Added",
};

export const SCAN_FILTERS = {
  all: "All leads",
  scanned: "Scanned",
  unscanned: "Not scanned",
  in_progress: "Scanning",
} as const;

export const WEBSITE_FILTERS = {
  all: "With or without",
  has: "Has a website",
  none: "No website",
} as const;

/** Ways to reach a business a lead must have; all chosen ones must match. */
export const CONTACT_FILTERS = {
  contact: "Contact found",
  email: "Has email",
  phone: "Has phone",
  social: "Has social",
} as const;
export type ContactFilter = keyof typeof CONTACT_FILTERS;

/** Distance choices in km from the centre of the search that found the lead. */
export const DISTANCE_FILTERS_KM = [2, 5, 10, 25] as const;

export const leadsViewSchema = z.object({
  query: z.string().trim().max(100).default(""),
  scan: z.enum(["all", "scanned", "unscanned", "in_progress"]).default("all"),
  website: z.enum(["all", "has", "none"]).default("all"),
  has: z.array(z.enum(["contact", "email", "phone", "social"])).max(4).default([]),
  minScore: z.number().int().min(0).max(100).nullable().default(null),
  maxScore: z.number().int().min(0).max(100).nullable().default(null),
  country: z.string().length(2).nullable().default(null),
  maxDistanceKm: z.number().positive().max(1000).nullable().default(null),
  category: z.string().max(100).nullable().default(null),
  searchId: z.string().max(60).nullable().default(null),
  /** Show leads whose category doesn't fit their search's niche; hidden by default. */
  showOffNiche: z.boolean().default(false),
  /** Show branches of big chains and franchises (KFC, Shoprite, banks); hidden by default. */
  showChains: z.boolean().default(false),
  /**
   * "Has a way to reach them", on by default: hides businesses Scout looked
   * up and found no channel for. Ones it hasn't looked up yet stay, marked.
   */
  reachableOnly: z.boolean().default(true),
  /**
   * List leads under the day and search that found them, on by default.
   * Sorting by a column turns it off for a flat list; the toggle brings it back.
   */
  groupBySearch: z.boolean().default(true),
  sorting: z
    .array(z.object({ id: z.enum(LEAD_COLUMNS), desc: z.boolean() }))
    .max(3)
    .default([{ id: "opportunityScore", desc: true }]),
  hidden: z.array(z.enum(LEAD_COLUMNS).exclude(["name"])).default(["reviewCount", "email", "search", "createdAt"]),
});

export type LeadsViewState = z.infer<typeof leadsViewSchema>;

export const DEFAULT_VIEW: LeadsViewState = leadsViewSchema.parse({});

/** Reads a stored view, falling back to defaults for anything invalid or missing. */
export function parseViewState(value: unknown): LeadsViewState {
  const parsed = leadsViewSchema.safeParse(value ?? {});
  return parsed.success ? parsed.data : DEFAULT_VIEW;
}

/** True when the state filters out any leads. */
export function hasActiveFilters(state: LeadsViewState): boolean {
  return state.query !== "" || activeFilterCount(state) > 0;
}

/** How many filters (not the search box) narrow the view, for the Filter button's badge. */
export function activeFilterCount(state: LeadsViewState): number {
  return (
    Number(state.scan !== "all") +
    Number(state.website !== "all") +
    state.has.length +
    Number(state.minScore !== null || state.maxScore !== null) +
    Number(state.country !== null) +
    Number(state.maxDistanceKm !== null) +
    Number(state.category !== null) +
    Number(state.searchId !== null)
  );
}

/** The view with every filter and the search box cleared; sorting and columns are kept. */
export function clearFilters(state: LeadsViewState): LeadsViewState {
  return {
    ...state,
    query: "",
    scan: "all",
    website: "all",
    has: [],
    minScore: null,
    maxScore: null,
    country: null,
    maxDistanceKm: null,
    category: null,
    searchId: null,
    showOffNiche: false,
    showChains: false,
    reachableOnly: true,
  };
}

const HAS: Record<ContactFilter, (row: LeadRow) => boolean> = {
  contact: (row) => row.contactFound,
  email: (row) => row.hasEmail,
  phone: (row) => row.hasPhone,
  social: (row) => row.hasSocial,
};

/** Applies the view's filters. Sorting is left to the table. */
export function filterLeads(rows: LeadRow[], state: LeadsViewState): LeadRow[] {
  const query = state.query.toLowerCase();
  return rows.filter((row) => {
    if (query) {
      const haystack = [row.name, row.domain, row.city, row.category, row.phone].filter(Boolean).join(" ").toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    if (state.scan === "scanned" && row.scanStatus !== "completed") return false;
    if (state.scan === "unscanned" && row.scanStatus !== null && row.scanStatus !== "failed") return false;
    if (state.scan === "in_progress" && row.scanStatus !== "queued" && row.scanStatus !== "running") return false;
    if (state.website === "has" && !row.website) return false;
    if (state.website === "none" && row.website) return false;
    if (!state.has.every((kind) => HAS[kind](row))) return false;
    if (state.minScore !== null && (row.opportunityScore === null || row.opportunityScore < state.minScore)) return false;
    if (state.maxScore !== null && (row.opportunityScore === null || row.opportunityScore > state.maxScore)) return false;
    if (state.country !== null && row.countryCode !== state.country) return false;
    if (state.maxDistanceKm !== null && (row.distanceKm === null || row.distanceKm > state.maxDistanceKm)) return false;
    if (state.category !== null && row.category !== state.category) return false;
    if (state.searchId !== null && row.searchId !== state.searchId && !row.foundBy.some((s) => s.searchId === state.searchId)) {
      return false;
    }
    if (row.offNiche && !state.showOffNiche) return false;
    if (row.chain && !state.showChains) return false;
    if (state.reachableOnly && row.reachStatus === "none") return false;
    return true;
  });
}

/** How many leads the current filters would show but are hidden for having no way to reach them. */
export function hiddenUnreachableCount(rows: LeadRow[], state: LeadsViewState): number {
  if (!state.reachableOnly) return 0;
  return filterLeads(rows, { ...state, reachableOnly: false }).filter((row) => row.reachStatus === "none").length;
}

/** How many leads the current filters would show but are hidden for being off niche. */
export function hiddenOffNicheCount(rows: LeadRow[], state: LeadsViewState): number {
  if (state.showOffNiche) return 0;
  return filterLeads(rows, { ...state, showOffNiche: true }).filter((row) => row.offNiche).length;
}

/** How many leads the current filters would show but are hidden for being chain branches. */
export function hiddenChainCount(rows: LeadRow[], state: LeadsViewState): number {
  if (state.showChains) return 0;
  return filterLeads(rows, { ...state, showChains: true }).filter((row) => row.chain).length;
}

/** A named view saved for the workspace. */
export type SavedLeadsView = { id: string; name: string; state: LeadsViewState };

const SORTABLE = new Set<string>(LEAD_COLUMNS);

/**
 * Writes a view into URL search params (only what differs from the default),
 * so going back to the leads page, or sharing its link, keeps the view.
 */
export function viewToSearchParams(state: LeadsViewState, viewId: string | null = null): URLSearchParams {
  const params = new URLSearchParams();
  if (viewId) params.set("view", viewId);
  if (state.query) params.set("q", state.query);
  if (state.scan !== DEFAULT_VIEW.scan) params.set("scan", state.scan);
  if (state.website !== "all") params.set("website", state.website);
  if (state.has.length > 0) params.set("has", state.has.join(","));
  if (state.minScore !== null) params.set("min", String(state.minScore));
  if (state.maxScore !== null) params.set("max", String(state.maxScore));
  if (state.country !== null) params.set("country", state.country);
  if (state.maxDistanceKm !== null) params.set("within", String(state.maxDistanceKm));
  if (state.category !== null) params.set("category", state.category);
  if (state.searchId !== null) params.set("search", state.searchId);
  if (state.showOffNiche) params.set("offniche", "1");
  if (state.showChains) params.set("chains", "show");
  if (!state.reachableOnly) params.set("reach", "all");
  if (!state.groupBySearch) params.set("group", "off");
  const sort = state.sorting.map((s) => `${s.id}.${s.desc ? "desc" : "asc"}`).join(",");
  if (sort !== DEFAULT_VIEW.sorting.map((s) => `${s.id}.${s.desc ? "desc" : "asc"}`).join(",")) params.set("sort", sort);
  const hidden = [...state.hidden].sort().join(",");
  if (hidden !== [...DEFAULT_VIEW.hidden].sort().join(",")) params.set("hidden", hidden || "none");
  return params;
}

/** Reads a view from URL search params; anything missing or invalid falls back to the default. */
export function viewFromSearchParams(params: URLSearchParams): { state: LeadsViewState; viewId: string | null } {
  const min = params.get("min");
  const max = params.get("max");
  const within = params.get("within");
  const has = params.get("has");
  const sort = params.get("sort");
  const hidden = params.get("hidden");
  const candidate: Record<keyof LeadsViewState, unknown> = {
    query: params.get("q") ?? undefined,
    scan: params.get("scan") ?? undefined,
    website: params.get("website") ?? undefined,
    has: has ? has.split(",") : undefined,
    minScore: min !== null && /^\d+$/.test(min) ? Number(min) : undefined,
    maxScore: max !== null && /^\d+$/.test(max) ? Number(max) : undefined,
    country: params.get("country")?.toUpperCase() ?? undefined,
    maxDistanceKm: within !== null && /^\d+(\.\d+)?$/.test(within) ? Number(within) : undefined,
    category: params.get("category") ?? undefined,
    searchId: params.get("search") ?? undefined,
    showOffNiche: params.get("offniche") === "1" ? true : undefined,
    showChains: params.get("chains") === "show" ? true : undefined,
    reachableOnly: params.get("reach") === "all" ? false : undefined,
    groupBySearch: params.get("group") === "off" ? false : undefined,
    sorting: sort
      ? sort
          .split(",")
          .map((part) => part.split("."))
          .filter(([id, dir]) => SORTABLE.has(id) && (dir === "asc" || dir === "desc"))
          .map(([id, dir]) => ({ id, desc: dir === "desc" }))
      : undefined,
    hidden: hidden === "none" ? [] : hidden ? hidden.split(",") : undefined,
  };
  // Each field falls back on its own, so one bad value does not reset the whole view.
  const state = { ...DEFAULT_VIEW };
  for (const key of Object.keys(candidate) as (keyof LeadsViewState)[]) {
    const field = leadsViewSchema.shape[key].safeParse(candidate[key]);
    if (field.success) Object.assign(state, { [key]: field.data });
  }
  return { state, viewId: params.get("view") };
}
