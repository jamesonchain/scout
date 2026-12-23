import { describe, expect, it } from "vitest";
import { countUpValue, easeOutCubic } from "./count-up";

describe("easeOutCubic", () => {
  it("runs from 0 to 1", () => {
    expect(easeOutCubic(0)).toBe(0);
    expect(easeOutCubic(1)).toBe(1);
  });

  it("is past halfway at the halfway point", () => {
    expect(easeOutCubic(0.5)).toBeCloseTo(0.875);
  });

  it("clamps outside 0 to 1", () => {
    expect(easeOutCubic(-1)).toBe(0);
    expect(easeOutCubic(2)).toBe(1);
  });
});

describe("countUpValue", () => {
  it("starts at 0 and lands exactly on the target", () => {
    expect(countUpValue(87, 0, 900)).toBe(0);
    expect(countUpValue(87, 900, 900)).toBe(87);
    expect(countUpValue(87, 5000, 900)).toBe(87);
  });

  it("only shows whole numbers", () => {
    expect(Number.isInteger(countUpValue(87, 123, 900))).toBe(true);
  });

  it("jumps straight to the target with no duration", () => {
    expect(countUpValue(42, 0, 0)).toBe(42);
  });
});
