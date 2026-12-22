import { describe, expect, it } from "vitest";
import { clampScore, opportunityLabel, opportunityTone, qualityTone } from "@/lib/score";

describe("clampScore", () => {
  it.each([
    [-5, 0],
    [0, 0],
    [49.4, 49],
    [49.5, 50],
    [100, 100],
    [140, 100],
    [Number.NaN, 0],
    [Number.POSITIVE_INFINITY, 0],
  ])("clamps %s to %s", (input, expected) => {
    expect(clampScore(input)).toBe(expected);
  });
});

describe("qualityTone", () => {
  it.each([
    [100, "good"],
    [80, "good"],
    [79, "fair"],
    [50, "fair"],
    [49, "poor"],
    [0, "poor"],
  ] as const)("maps %s to %s", (score, tone) => {
    expect(qualityTone(score)).toBe(tone);
  });
});

describe("opportunityTone", () => {
  it("shows a high opportunity (weak site) as poor", () => {
    expect(opportunityTone(90)).toBe("poor");
  });

  it("shows a low opportunity (strong site) as good", () => {
    expect(opportunityTone(10)).toBe("good");
  });

  it("shows the middle band as fair", () => {
    expect(opportunityTone(35)).toBe("fair");
  });
});

describe("opportunityLabel", () => {
  it.each([
    [95, "Hot lead"],
    [70, "Hot lead"],
    [69, "Warm lead"],
    [40, "Warm lead"],
    [39, "Low priority"],
  ])("labels %s as %s", (score, label) => {
    expect(opportunityLabel(score)).toBe(label);
  });
});
