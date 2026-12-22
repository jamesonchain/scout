import { describe, expect, it } from "vitest";
import { siteHealthScore } from "./health";

describe("siteHealthScore", () => {
  it("weights categories like the scoring engine", () => {
    // speed 20 × 50 + mobile 15 × 100 = 2500 / 35 ≈ 71.
    expect(siteHealthScore({ speed: 50, mobile: 100 })).toBe(71);
  });

  it("is the plain value when every category scores the same", () => {
    expect(siteHealthScore({ speed: 40, seo: 40, links: 40, trust: 40 })).toBe(40);
  });

  it("is null when nothing was scored", () => {
    expect(siteHealthScore({})).toBeNull();
  });
});
