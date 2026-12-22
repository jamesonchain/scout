import { describe, expect, it } from "vitest";
import fixture from "../__fixtures__/context-dev-search.json";
import { nameFromTitle, normalizeSearchResults } from "./search";

describe("normalizeSearchResults", () => {
  const results = normalizeSearchResults(fixture);

  it("keeps business sites and drops directories and roundups", () => {
    expect(results.map((b) => b.domain)).toEqual([
      "mrrooter.com",
      "plumbandorder.com",
      "austinsgreatestplumbing.com",
      "plumbersthatcare.com",
      "rootermanofaustin.com",
      "abchomeandcommercial.com",
      "reliantplumbing.com",
    ]);
  });

  it("names businesses from their titles", () => {
    const names = Object.fromEntries(results.map((b) => [b.domain, b.name]));
    expect(names["plumbandorder.com"]).toBe("Plumb & Order");
    expect(names["rootermanofaustin.com"]).toBe("Rooter-Man of Austin");
    expect(names["mrrooter.com"]).toBe("Mr. Rooter Plumbing");
    expect(names["plumbersthatcare.com"]).toBe("Economy Plumbing Services");
  });

  it("uses the domain when every title segment is a tagline", () => {
    const names = Object.fromEntries(results.map((b) => [b.domain, b.name]));
    expect(names["reliantplumbing.com"]).toBe("reliantplumbing.com");
  });

  it("marks results as found by search with no location", () => {
    expect(results[0]).toMatchObject({ source: "context_dev", via: "search", latitude: null, city: null });
  });
});

describe("nameFromTitle", () => {
  it("prefers the segment that matches the domain", () => {
    expect(nameFromTitle("Acme Co - Plumbing in Austin", "acmeco.com")).toBe("Acme Co");
  });

  it("falls back to the last segment", () => {
    expect(nameFromTitle("Plumbing in Austin | Smith & Sons", "ssplumb.com")).toBe("Smith & Sons");
  });

  it("skips tagline segments", () => {
    expect(nameFromTitle("Smith & Sons | Call Today for Free Estimates", "ssplumb.com")).toBe("Smith & Sons");
  });

  it("returns the whole title when there is one segment", () => {
    expect(nameFromTitle("Smith Plumbing", "x.com")).toBe("Smith Plumbing");
  });
});
