import { describe, expect, it } from "vitest";
import { EL_PADRINO } from "./__fixtures__/score-cases";
import { healthLabel, healthTone, websiteHealth, websiteNeed } from "./website-health";

describe("websiteHealth", () => {
  it("is the weighted average of the bars: El Padrino is 85", () => {
    // (99·20 + 100·15 + 100·15 + 25·15 + 100·10 + 70·10 + 100·5 + 100·5) / 95 = 84.8.
    expect(websiteHealth(EL_PADRINO.categoryScores)).toBe(EL_PADRINO.health);
  });

  it("weights categories like the scoring engine and skips the ones not scored", () => {
    // speed 20 × 50 + mobile 15 × 100 = 2500 / 35 ≈ 71.
    expect(websiteHealth({ speed: 50, mobile: 100 })).toBe(71);
    expect(websiteHealth({ speed: 40, seo: 40, links: 40, trust: 40 })).toBe(40);
  });

  it("is null when nothing was scored", () => {
    expect(websiteHealth({})).toBeNull();
    expect(websiteHealth(null)).toBeNull();
    expect(websiteHealth(undefined)).toBeNull();
  });
});

describe("health wording and color", () => {
  it("is green and in good shape when high, red when low", () => {
    expect(healthTone(85)).toBe("good");
    expect(healthLabel(85)).toBe("In good shape");
    expect(healthTone(60)).toBe("fair");
    expect(healthLabel(60)).toBe("Needs work");
    expect(healthTone(30)).toBe("poor");
    expect(healthLabel(30)).toBe("Needs attention");
  });
});

describe("websiteNeed", () => {
  it("runs the other way from health", () => {
    expect(websiteNeed(100)).toBe(0);
    expect(websiteNeed(85)).toBe(32);
    expect(websiteNeed(50)).toBe(66);
    expect(websiteNeed(0)).toBe(100);
  });
});
