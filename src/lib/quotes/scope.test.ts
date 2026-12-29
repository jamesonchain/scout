import { describe, expect, it } from "vitest";
import { LARGER_BUSINESS_FACTOR, QUOTE_ITEMS } from "@/config/quote";
import type { CategoryScores } from "@/db/schema";
import { failingCategories, professionalGroup, suggestScope, type ScopeInput } from "./scope";

const good: CategoryScores = { speed: 92, mobile: 95, seo: 90, conversion: 88, design: 85, trust: 90, accessibility: 91, security: 100, links: 100 };
const base: ScopeInput = { hasWebsite: true, categoryScores: good, issueCodes: [], searchedNiche: "bakeries", category: "Bakery", reviewCount: 40, locations: 1 };
const ids = (input: Partial<ScopeInput>) => suggestScope({ ...base, ...input }).lines.map((l) => l.id);
const hoursOf = (input: Partial<ScopeInput>, id: string) => suggestScope({ ...base, ...input }).lines.find((l) => l.id === id)?.hours;

describe("scope from the audit", () => {
  it("suggests a starter site for a business with no website, with pages for its type", () => {
    expect(ids({ hasWebsite: false, categoryScores: null })).toEqual([
      "starter_site",
      "extra_page:menu",
      "extra_page:gallery",
      "contact_form",
      "map",
      "basic_seo",
    ]);
    expect(ids({ hasWebsite: false, categoryScores: null, searchedNiche: "plumbers", category: "Plumber" })).toContain("extra_page:areas-covered");
  });

  it("gives a business type Scout doesn't know a services page", () => {
    expect(ids({ hasWebsite: false, categoryScores: null, searchedNiche: "candle makers", category: null })).toContain("extra_page:services");
  });

  it("suggests one fix for each failing area of an existing site, biggest weight first", () => {
    const scores = { ...good, speed: 34, mobile: 52, seo: 61, security: 0, conversion: 40 };
    expect(ids({ categoryScores: scores })).toEqual(["fix_speed", "fix_mobile", "fix_seo", "fix_contact", "fix_security"]);
    expect(failingCategories(scores)).toEqual(["speed", "mobile", "seo", "conversion", "security"]);
  });

  it("adds online booking when the audit found none", () => {
    expect(ids({ categoryScores: { ...good, conversion: 60 }, issueCodes: ["no_online_booking"] })).toEqual(["fix_contact", "fix_booking"]);
  });

  it("says why, using the audit's numbers", () => {
    const { reasons } = suggestScope({ ...base, categoryScores: { ...good, speed: 34 } });
    expect(reasons).toContain("From the audit: a fix for each weak area (speed 34).");
  });

  it("suggests nothing for a healthy site, and asks for a scan before there is one", () => {
    expect(suggestScope(base)).toMatchObject({ lines: [], reasons: [expect.stringMatching(/no weak areas/)] });
    expect(suggestScope({ ...base, categoryScores: null })).toMatchObject({ lines: [], reasons: [expect.stringMatching(/^No scan yet/)] });
  });

  it("takes each line's hours from the editable config", () => {
    expect(hoursOf({ categoryScores: { ...good, speed: 10 } }, "fix_speed")).toBe(QUOTE_ITEMS.fix_speed.hours);
    expect(hoursOf({ hasWebsite: false, categoryScores: null }, "starter_site")).toBe(QUOTE_ITEMS.starter_site.hours);
  });
});

describe("business size", () => {
  it("adds a practice areas page and a more formal design for a law firm, and says so", () => {
    const scope = suggestScope({ ...base, hasWebsite: false, categoryScores: null, searchedNiche: "lawyers", category: "Law firm" });
    expect(scope.lines.map((l) => l.id)).toEqual(expect.arrayContaining(["extra_page:practice-areas", "formal_design", "compliance_pages"]));
    expect(scope.reasons).toContain("Lawyers: added practice areas and our team pages.");
    expect(scope.reasons).toContain("Law firm: added a more formal design and policy pages.");
  });

  it("adds the group's pages when the niche didn't list them", () => {
    const scope = suggestScope({ ...base, hasWebsite: false, categoryScores: null, searchedNiche: "notary public", category: null });
    expect(scope.lines.map((l) => l.id)).toContain("extra_page:practice-areas");
    expect(scope.reasons).toContain("Law firm: added a practice areas page, a more formal design and policy pages.");
  });

  it("treats medical and finance businesses as professional too, but not a beauty clinic found in a salon search", () => {
    expect(professionalGroup("dentists", [])?.id).toBe("medical");
    expect(professionalGroup(null, ["Wealth management"])?.id).toBe("finance");
    expect(professionalGroup("salons", ["Beauty clinic"])).toBeNull();
    expect(ids({ searchedNiche: "Hair salons", category: "Beauty clinic" })).not.toContain("formal_design");
  });

  it("grows design and build hours for a busy business, adds a reviews section, and says why", () => {
    const scores = { ...good, speed: 30, seo: 50 };
    const scope = suggestScope({ ...base, categoryScores: scores, reviewCount: 240 });
    expect(scope.lines.find((l) => l.id === "fix_speed")!.hours).toBe(QUOTE_ITEMS.fix_speed.hours * LARGER_BUSINESS_FACTOR);
    // Search fixes don't grow with the business.
    expect(scope.lines.find((l) => l.id === "fix_seo")!.hours).toBe(QUOTE_ITEMS.fix_seo.hours);
    expect(scope.lines.map((l) => l.id)).toContain("reviews_section");
    expect(scope.reasons).toContain("240 Google reviews: a bigger business, so design and build hours are 25% higher, with a reviews section.");
  });

  it("adds a locations page sized to the branches", () => {
    const scope = suggestScope({ ...base, hasWebsite: false, categoryScores: null, locations: 3 });
    expect(scope.lines.find((l) => l.id === "locations_page")!.hours).toBe(QUOTE_ITEMS.locations_page.hours + 3);
    expect(scope.lines.find((l) => l.id === "starter_site")!.hours).toBe(20);
    expect(scope.reasons.at(-1)).toBe("3 locations: a bigger business, so design and build hours are 25% higher, with a locations page.");
  });

  it("leaves a small, single branch business as it is", () => {
    const scope = suggestScope({ ...base, hasWebsite: false, categoryScores: null, reviewCount: 12, locations: 1 });
    expect(scope.lines.find((l) => l.id === "starter_site")!.hours).toBe(QUOTE_ITEMS.starter_site.hours);
    expect(scope.reasons.some((r) => r.includes("bigger business"))).toBe(false);
  });
});
