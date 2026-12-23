import { describe, expect, it } from "vitest";
import { NO_WEBSITE_BASE, noWebsiteOpportunity } from "./no-website";

describe("noWebsiteOpportunity", () => {
  it("starts high for a business with a social presence and plenty of reviews", () => {
    expect(noWebsiteOpportunity({ reviewCount: 80, hasSocial: true })).toBe(NO_WEBSITE_BASE);
  });

  it("rises when the business has little else online", () => {
    expect(noWebsiteOpportunity({ reviewCount: 2, hasSocial: true })).toBe(95);
    expect(noWebsiteOpportunity({ reviewCount: null, hasSocial: false })).toBe(95);
    expect(noWebsiteOpportunity({ reviewCount: 0, hasSocial: false })).toBe(100);
  });

  it("always outranks any site Scout could scan as merely weak", () => {
    expect(noWebsiteOpportunity({ reviewCount: 500, hasSocial: true })).toBeGreaterThanOrEqual(90);
  });
});
