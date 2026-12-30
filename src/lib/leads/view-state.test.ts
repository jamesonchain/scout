import { describe, expect, it } from "vitest";
import type { LeadRow } from "./types";
import {
  hiddenChainCount,
  hiddenOffNicheCount,
  hiddenUnreachableCount,
  activeFilterCount,
  clearFilters,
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
  reach: ["phone", "whatsapp"],
  reachStatus: "reachable",
  opportunityScore: null,
  health: null,
  scannable: false,
  direct: { phone: null, call: null, whatsapp: null, whatsappLevel: "call_only", email: null },
  scanStatus: null,
  searchId: "srch_1",
  searchLabel: "Plumbers in Austin, TX",
  foundBy: [],
  createdAt: "2026-06-01T00:00:00.000Z",
  unlocked: false,
  offNiche: false,
  chain: null,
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

describe("group by search", () => {
  it("is on by default and survives a round trip through the link when off", () => {
    expect(DEFAULT_VIEW.groupBySearch).toBe(true);
    expect(viewToSearchParams(DEFAULT_VIEW).has("group")).toBe(false);
    const flat = { ...DEFAULT_VIEW, groupBySearch: false };
    const params = viewToSearchParams(flat);
    expect(params.get("group")).toBe("off");
    expect(viewFromSearchParams(params).state.groupBySearch).toBe(false);
  });

  it("stays on for saved views made before it existed, and clearing filters keeps it", () => {
    const old: Partial<LeadsViewState> = { ...DEFAULT_VIEW };
    delete old.groupBySearch;
    expect(parseViewState(old).groupBySearch).toBe(true);
    expect(clearFilters({ ...DEFAULT_VIEW, groupBySearch: false }).groupBySearch).toBe(false);
  });
});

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

  it("filters by website", () => {
    const mixed = [row({ id: "w" }), row({ id: "n", website: null, domain: null })];
    expect(filterLeads(mixed, { ...DEFAULT_VIEW, website: "none" }).map((r) => r.id)).toEqual(["n"]);
    expect(filterLeads(mixed, { ...DEFAULT_VIEW, website: "has" }).map((r) => r.id)).toEqual(["w"]);
  });

  it("needs every chosen way to reach the business", () => {
    const reach = [
      row({ id: "p" }),
      row({ id: "pe", hasEmail: true }),
      row({ id: "all", hasEmail: true, hasSocial: true }),
      row({ id: "none", hasPhone: false, contactFound: false }),
    ];
    const pick = (has: LeadsViewState["has"]) => filterLeads(reach, { ...DEFAULT_VIEW, has }).map((r) => r.id);
    expect(pick(["contact"])).toEqual(["p", "pe", "all"]);
    expect(pick(["email"])).toEqual(["pe", "all"]);
    expect(pick(["email", "social"])).toEqual(["all"]);
    expect(pick(["phone"])).toEqual(["p", "pe", "all"]);
  });

  it("filters by score range", () => {
    expect(ids({ minScore: 40, maxScore: 69 })).toEqual([]);
    expect(ids({ maxScore: 39 })).toEqual(["e"]);
  });

  it("filters by country and distance", () => {
    const places = [row({ id: "uk", countryCode: "GB", distanceKm: 1 }), row({ id: "far", distanceKm: 40 }), row({ id: "web", distanceKm: null })];
    expect(filterLeads(places, { ...DEFAULT_VIEW, country: "GB" }).map((r) => r.id)).toEqual(["uk"]);
    expect(filterLeads(places, { ...DEFAULT_VIEW, maxDistanceKm: 10 }).map((r) => r.id)).toEqual(["uk"]);
  });

  it("filters by category and search", () => {
    expect(ids({ category: "Bakery" })).toEqual(["b"]);
    expect(ids({ searchId: "srch_1" })).toEqual(["a", "c", "d", "e"]);
  });

  it("counts a lead as found by every search that found it, not only the first", () => {
    const later = { searchId: "srch_9", niche: "Bakeries", location: "Dallas", searchedAt: "2026-12-20T10:00:00.000Z" };
    const found = filterLeads(
      [...rows, row({ id: "f", name: "Fresh Loaf", searchId: "srch_2", foundBy: [later] })],
      { ...DEFAULT_VIEW, searchId: "srch_9" },
    );
    expect(found.map((r) => r.id)).toEqual(["f"]);
  });

  it("hides leads outside their search's niche until asked, and counts them", () => {
    const withOff = [...rows, row({ id: "f", name: "Wanderlust Tours", category: "Travel agency", offNiche: true })];
    expect(filterLeads(withOff, DEFAULT_VIEW).map((r) => r.id)).toEqual(["a", "b", "c", "d", "e"]);
    expect(hiddenOffNicheCount(withOff, DEFAULT_VIEW)).toBe(1);
    expect(hiddenOffNicheCount(withOff, { ...DEFAULT_VIEW, category: "Bakery" })).toBe(0);
    const shown = { ...DEFAULT_VIEW, showOffNiche: true };
    expect(filterLeads(withOff, shown).map((r) => r.id)).toContain("f");
    expect(hiddenOffNicheCount(withOff, shown)).toBe(0);
  });

  it("hides chain branches until asked, counts them, and keeps the choice in the link", () => {
    const withChain = [...rows, row({ id: "kfc", name: "KFC Adeola Odeku", chain: "KFC" })];
    expect(filterLeads(withChain, DEFAULT_VIEW).map((r) => r.id)).not.toContain("kfc");
    expect(hiddenChainCount(withChain, DEFAULT_VIEW)).toBe(1);
    const shown = { ...DEFAULT_VIEW, showChains: true };
    expect(filterLeads(withChain, shown).map((r) => r.id)).toContain("kfc");
    expect(hiddenChainCount(withChain, shown)).toBe(0);
    expect(viewToSearchParams(shown).get("chains")).toBe("show");
    expect(viewFromSearchParams(new URLSearchParams("chains=show")).state.showChains).toBe(true);
    expect(viewFromSearchParams(new URLSearchParams("")).state.showChains).toBe(false);
    expect(clearFilters(shown).showChains).toBe(false);
  });

  it("hides leads Scout found no way to reach, keeps ones not checked yet, and counts the hidden", () => {
    const withReach = [
      ...rows,
      row({ id: "none", reachStatus: "none", reach: [], contactFound: false }),
      row({ id: "later", reachStatus: "unchecked", reach: [], contactFound: false }),
    ];
    const shownIds = filterLeads(withReach, DEFAULT_VIEW).map((r) => r.id);
    expect(shownIds).toContain("later");
    expect(shownIds).not.toContain("none");
    expect(hiddenUnreachableCount(withReach, DEFAULT_VIEW)).toBe(1);
    const all = { ...DEFAULT_VIEW, reachableOnly: false };
    expect(filterLeads(withReach, all).map((r) => r.id)).toContain("none");
    expect(hiddenUnreachableCount(withReach, all)).toBe(0);
  });

  it("keeps the reach filter on when filters are cleared", () => {
    expect(clearFilters({ ...DEFAULT_VIEW, reachableOnly: false }).reachableOnly).toBe(true);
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
    expect(hasActiveFilters({ ...DEFAULT_VIEW, website: "none" })).toBe(true);
  });

  it("counts a score range once and each contact need on its own", () => {
    expect(activeFilterCount({ ...DEFAULT_VIEW, minScore: 40, maxScore: 69, has: ["email", "phone"] })).toBe(3);
  });

  it("clears filters but keeps sorting and columns", () => {
    const busy = { ...DEFAULT_VIEW, query: "x", website: "none" as const, has: ["email" as const], hidden: [] };
    expect(clearFilters(busy)).toEqual({ ...DEFAULT_VIEW, hidden: [] });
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
      website: "none",
      has: ["email", "social"],
      minScore: 40,
      maxScore: 69,
      country: "NG",
      maxDistanceKm: 5,
      category: "Dentist",
      searchId: "srch_1",
      showOffNiche: true,
      showChains: true,
      reachableOnly: false,
      groupBySearch: false,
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
