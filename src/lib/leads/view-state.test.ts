import { describe, expect, it } from "vitest";
import type { LeadRow } from "./types";
import {
  DEFAULT_VIEW,
  filterLeads,
  hasActiveFilters,
  type LeadsViewState,
  parseViewState,
  viewFromSearchParams,
  viewToSearchParams,
} from "./view-state";

const row = (overrides: Partial<LeadRow>): LeadRow => ({
  id: "lead_1",
  name: "Acme Plumbing",
  domain: "acmeplumbing.com",
  website: "https://acmeplumbing.com",
  category: "Plumber",
  city: "Austin",
  region: "TX",
  rating: 4.5,
  reviewCount: 30,
  phone: "+15125550100",
  email: null,
  countryCode: "US",
  distanceKm: 3.2,
  hasEmail: false,
  hasPhone: true,
  hasSocial: false,
  contactFound: true,
  opportunityScore: null,
  scanStatus: null,
  searchId: "srch_1",
  searchLabel: "Plumbers in Austin, TX",
  createdAt: "2026-06-01T00:00:00.000Z",
  unlocked: false,
  ...overrides,
});

const rows = [
  row({ id: "a", name: "Acme Plumbing", opportunityScore: 82, scanStatus: "completed" }),
  row({ id: "b", name: "Best Bakery", category: "Bakery", city: "Dallas", searchId: "srch_2" }),
  row({ id: "c", name: "Clear Drains", scanStatus: "running" }),
  row({ id: "d", name: "Delta Pipes", scanStatus: "failed" }),
  row({ id: "e", name: "Echo Heating", opportunityScore: 35, scanStatus: "completed" }),
];
const ids = (state: Partial<typeof DEFAULT_VIEW>) => filterLeads(rows, { ...DEFAULT_VIEW, ...state }).map((r) => r.id);

describe("filterLeads", () => {
  it("keeps everything by default", () => {
    expect(ids({})).toEqual(["a", "b", "c", "d", "e"]);
  });

  it("searches name, domain, city and category", () => {
    expect(ids({ query: "bakery" })).toEqual(["b"]);
    expect(ids({ query: "DALLAS" })).toEqual(["b"]);
    expect(ids({ query: "acmeplumbing.com" })).toEqual(["a", "b", "c", "d", "e"]);
  });

  it("filters by scan state, counting failed scans as not scanned", () => {
    expect(ids({ scan: "scanned" })).toEqual(["a", "e"]);
    expect(ids({ scan: "unscanned" })).toEqual(["b", "d"]);
    expect(ids({ scan: "in_progress" })).toEqual(["c"]);
  });

  it("filters by minimum score, dropping unscanned leads", () => {
    expect(ids({ minScore: 70 })).toEqual(["a"]);
    expect(ids({ minScore: 0 })).toEqual(["a", "e"]);
  });

  it("filters by category and search", () => {
    expect(ids({ category: "Bakery" })).toEqual(["b"]);
    expect(ids({ searchId: "srch_1" })).toEqual(["a", "c", "d", "e"]);
  });
});

describe("parseViewState", () => {
  it("fills defaults", () => {
    expect(parseViewState({ query: "dent" })).toEqual({ ...DEFAULT_VIEW, query: "dent" });
    expect(parseViewState(null)).toEqual(DEFAULT_VIEW);
  });

  it("falls back to defaults for invalid state", () => {
    expect(parseViewState({ minScore: 500 })).toEqual(DEFAULT_VIEW);
    expect(parseViewState({ sorting: [{ id: "password", desc: true }] })).toEqual(DEFAULT_VIEW);
    expect(parseViewState({ hidden: ["name"] })).toEqual(DEFAULT_VIEW);
  });

  it("sorts by Opportunity Score, highest first, by default", () => {
    expect(DEFAULT_VIEW.sorting).toEqual([{ id: "opportunityScore", desc: true }]);
  });
});

describe("hasActiveFilters", () => {
  it("ignores sorting and columns", () => {
    expect(hasActiveFilters(DEFAULT_VIEW)).toBe(false);
    expect(hasActiveFilters({ ...DEFAULT_VIEW, hidden: [], sorting: [] })).toBe(false);
    expect(hasActiveFilters({ ...DEFAULT_VIEW, minScore: 40 })).toBe(true);
  });
});

describe("view search params", () => {
  it("writes nothing for the default view", () => {
    expect(viewToSearchParams(DEFAULT_VIEW).toString()).toBe("");
  });

  it("round trips a filtered, sorted view", () => {
    const state: LeadsViewState = {
      query: "dental",
      scan: "scanned",
      minScore: 40,
      category: "Dentist",
      searchId: "srch_1",
      sorting: [
        { id: "rating", desc: false },
        { id: "name", desc: true },
      ],
      hidden: [],
    };
    const params = viewToSearchParams(state, "view_9");
    expect(viewFromSearchParams(new URLSearchParams(params.toString()))).toEqual({ state, viewId: "view_9" });
  });

  it("ignores invalid values", () => {
    const { state } = viewFromSearchParams(new URLSearchParams("scan=bogus&min=abc&sort=evil.up,rating.asc&hidden=name"));
    expect(state.scan).toBe("all");
    expect(state.minScore).toBeNull();
    expect(state.sorting).toEqual([{ id: "rating", desc: false }]);
    expect(state.hidden).toEqual(DEFAULT_VIEW.hidden);
  });
});
