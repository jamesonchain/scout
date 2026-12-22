import { describe, expect, it } from "vitest";
import { scoreSpeed } from "./speed";
import { fastPageSpeed, healthyInput } from "./test-helpers";

const codes = (r: { issues: { code: string }[] }) => r.issues.map((i) => i.code);

describe("scoreSpeed", () => {
  it("weights mobile 70% and desktop 30%", () => {
    const input = healthyInput({
      mobile: fastPageSpeed("mobile", { scores: { performance: 40 } }),
      desktop: fastPageSpeed("desktop", { scores: { performance: 90 } }),
    });
    expect(scoreSpeed(input).score).toBe(55);
  });

  it("uses whichever run exists", () => {
    expect(scoreSpeed(healthyInput({ desktop: null })).score).toBe(95);
    expect(scoreSpeed(healthyInput({ mobile: null })).score).toBe(95);
  });

  it("has no score without PageSpeed data", () => {
    expect(scoreSpeed(healthyInput({ mobile: null, desktop: null }))).toEqual({ score: null, issues: [] });
  });

  it("finds nothing wrong with a fast site", () => {
    expect(scoreSpeed(healthyInput()).issues).toEqual([]);
  });

  it("flags a slow mobile site, critical below 25", () => {
    const high = scoreSpeed(healthyInput({ mobile: fastPageSpeed("mobile", { scores: { performance: 40 } }) }));
    expect(high.issues.find((i) => i.code === "slow_on_mobile")?.severity).toBe("high");
    const critical = scoreSpeed(healthyInput({ mobile: fastPageSpeed("mobile", { scores: { performance: 20 } }) }));
    expect(critical.issues.find((i) => i.code === "slow_on_mobile")?.severity).toBe("critical");
  });

  it("uses Core Web Vitals thresholds for the main content", () => {
    const at = (lcpMs: number) =>
      scoreSpeed(healthyInput({ mobile: fastPageSpeed("mobile", { metrics: { lcpMs } }) })).issues.find(
        (i) => i.code === "slow_main_content",
      )?.severity;
    expect(at(2500)).toBeUndefined();
    expect(at(3000)).toBe("medium");
    expect(at(4001)).toBe("high");
  });

  it("explains each slow loading phase", () => {
    const result = scoreSpeed(
      healthyInput({
        mobile: fastPageSpeed("mobile", {
          metrics: { fcpMs: 3500, ttfbMs: 2000, tbtMs: 900, cls: 0.3, totalBytes: 6_000_000 },
        }),
      }),
    );
    expect(codes(result)).toEqual(["slow_first_paint", "slow_server", "page_freezes", "layout_shift", "heavy_page"]);
    expect(result.issues.every((i) => i.category === "speed" && i.fix.length > 20)).toBe(true);
  });

  it("uses low severity for borderline metrics", () => {
    const result = scoreSpeed(
      healthyInput({ mobile: fastPageSpeed("mobile", { metrics: { ttfbMs: 900, cls: 0.15, totalBytes: 3_500_000 } }) }),
    );
    expect(result.issues.map((i) => [i.code, i.severity])).toEqual([
      ["slow_server", "low"],
      ["layout_shift", "low"],
      ["heavy_page", "low"],
    ]);
  });

  it("puts the measured value in the description", () => {
    const result = scoreSpeed(healthyInput({ mobile: fastPageSpeed("mobile", { metrics: { lcpMs: 18079 } }) }));
    expect(result.issues[0].description).toContain("18.1s");
    expect(result.issues[0].evidence).toEqual({ lcpMs: 18079 });
  });
});
