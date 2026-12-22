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

export const leadsViewSchema = z.object({
  query: z.string().trim().max(100).default(""),
  scan: z.enum(["all", "scanned", "unscanned", "in_progress"]).default("all"),
  minScore: z.number().int().min(0).max(100).nullable().default(null),
  category: z.string().max(100).nullable().default(null),
  searchId: z.string().max(60).nullable().default(null),
  sorting: z
    .array(z.object({ id: z.enum(LEAD_COLUMNS), desc: z.boolean() }))
    .max(3)
    .default([{ id: "opportunityScore", desc: true }]),
  hidden: z.array(z.enum(LEAD_COLUMNS).exclude(["name"])).default(["reviewCount", "email"]),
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
  return state.query !== "" || state.scan !== "all" || state.minScore !== null || state.category !== null || state.searchId !== null;
}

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
    if (state.minScore !== null && (row.opportunityScore === null || row.opportunityScore < state.minScore)) return false;
    if (state.category !== null && row.category !== state.category) return false;
    if (state.searchId !== null && row.searchId !== state.searchId) return false;
    return true;
  });
}

/** A named view saved for the workspace. */
export type SavedLeadsView = { id: string; name: string; state: LeadsViewState };
