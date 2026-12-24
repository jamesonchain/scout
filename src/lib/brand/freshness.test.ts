import { describe, expect, it } from "vitest";
import { BRAND_KIT_MAX_AGE_DAYS, DAY_MS } from "@/config/scan";
import { brandKitHasContent, needsBrandKit } from "./freshness";

const now = new Date("2026-12-24T12:00:00Z");
const daysAgo = (days: number) => new Date(now.getTime() - days * DAY_MS);

describe("needsBrandKit", () => {
  it("looks up a business with a website and no kit", () => {
    expect(needsBrandKit({ hasWebsite: true, kitUpdatedAt: null }, now)).toBe(true);
  });

  it("never looks up a business with no website", () => {
    expect(needsBrandKit({ hasWebsite: false, kitUpdatedAt: null }, now)).toBe(false);
  });

  it("reuses a recent kit and refreshes an old one", () => {
    expect(needsBrandKit({ hasWebsite: true, kitUpdatedAt: daysAgo(BRAND_KIT_MAX_AGE_DAYS - 1) }, now)).toBe(false);
    expect(needsBrandKit({ hasWebsite: true, kitUpdatedAt: daysAgo(BRAND_KIT_MAX_AGE_DAYS + 1) }, now)).toBe(true);
  });
});

describe("brandKitHasContent", () => {
  it("is false for a kit saved empty", () => {
    expect(brandKitHasContent({ logoUrl: null, iconUrl: null, colors: [], fonts: [] })).toBe(false);
  });

  it("is true with a logo, colors or fonts", () => {
    expect(brandKitHasContent({ logoUrl: "https://x.test/logo.png", iconUrl: null, colors: [], fonts: [] })).toBe(true);
    expect(brandKitHasContent({ logoUrl: null, iconUrl: null, colors: [{ hex: "#000000" }], fonts: [] })).toBe(true);
    expect(brandKitHasContent({ logoUrl: null, iconUrl: null, colors: [], fonts: [{ name: "Inter" }] })).toBe(true);
  });
});
