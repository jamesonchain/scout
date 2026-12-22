import { describe, expect, it } from "vitest";
import { SERVICE_IDS } from "@/config/onboarding";
import { DEFAULT_SCOPE, defaultProposalTitle, defaultScope } from "./defaults";

describe("defaultScope", () => {
  it("has a starting scope for every service", () => {
    for (const id of SERVICE_IDS) expect(DEFAULT_SCOPE[id].length).toBeGreaterThan(0);
  });

  it("puts the deal value on the first item", () => {
    const scope = defaultScope("seo", 250_000);
    expect(scope[0].priceCents).toBe(250_000);
    expect(scope.slice(1).every((item) => item.priceCents === 0)).toBe(true);
  });

  it("falls back to web design", () => {
    expect(defaultScope(null, 0)[0].title).toBe("Design");
  });
});

describe("defaultProposalTitle", () => {
  it("names the work and the business", () => {
    expect(defaultProposalTitle("Riley's Roofing", "seo")).toBe("Local SEO for Riley's Roofing");
    expect(defaultProposalTitle("Riley's Roofing", null)).toBe("Website redesign for Riley's Roofing");
  });
});
