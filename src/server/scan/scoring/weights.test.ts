import { describe, expect, it } from "vitest";
import type { IssueDraft } from "../types";
import { blend, CATEGORY_WEIGHTS, clampScore, megabytes, opportunityFromQuality, penaltyScore, seconds } from "./weights";

const issue = (severity: IssueDraft["severity"]): IssueDraft => ({
  code: "x",
  category: "seo",
  severity,
  title: "",
  description: "",
  fix: "",
});

describe("scoring weights", () => {
  it("sum to 100", () => {
    expect(Object.values(CATEGORY_WEIGHTS).reduce((a, b) => a + b, 0)).toBe(100);
  });

  it("penalise each issue by severity", () => {
    expect(penaltyScore([])).toBe(100);
    expect(penaltyScore([issue("low")])).toBe(95);
    expect(penaltyScore([issue("medium"), issue("high")])).toBe(55);
    expect(penaltyScore([issue("critical"), issue("critical"), issue("low")])).toBe(0);
    expect(penaltyScore([issue("low")], 25)).toBe(70);
  });

  it("cap a category with a critical issue", () => {
    expect(penaltyScore([issue("critical")])).toBe(20);
  });

  it("curve quality into opportunity", () => {
    expect(opportunityFromQuality(100)).toBe(0);
    expect(opportunityFromQuality(0)).toBe(100);
    expect(opportunityFromQuality(50)).toBe(66);
    expect(opportunityFromQuality(90)).toBe(25);
    expect(opportunityFromQuality(97)).toBe(12);
    expect(penaltyScore([issue("low")], 25)).toBe(70);
  });

  it("blend a Lighthouse score with the rule score", () => {
    expect(blend(80, 60)).toBe(70);
    expect(blend(null, 60)).toBe(60);
    expect(blend(undefined, 45)).toBe(45);
  });

  it("clamp and format", () => {
    expect(clampScore(-4)).toBe(0);
    expect(clampScore(104)).toBe(100);
    expect(clampScore(49.5)).toBe(50);
    expect(seconds(18079)).toBe("18.1s");
    expect(megabytes(6571967)).toBe("6.6 MB");
  });
});
