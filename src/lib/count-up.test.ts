import { describe, expect, it } from "vitest";
import { countUpValue, easeOutCubic, tweenValue } from "./count-up";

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

describe("tweenValue", () => {
  it("starts at from and lands exactly on to", () => {
    expect(tweenValue(0, 1234, 0, 400)).toBe(0);
    expect(tweenValue(0, 1234, 400, 400)).toBe(1234);
    expect(tweenValue(0, 1234, 9999, 400)).toBe(1234);
  });

  it("moves from an old value to a new one, up or down", () => {
    const up = tweenValue(500, 900, 200, 400);
    expect(up).toBeGreaterThan(500);
    expect(up).toBeLessThan(900);
    const down = tweenValue(900, 500, 200, 400);
    expect(down).toBeLessThan(900);
    expect(down).toBeGreaterThan(500);
  });

  it("rounds to the step, so money in cents counts in whole dollars", () => {
    for (const elapsed of [50, 120, 260, 399]) expect(tweenValue(0, 250_000, elapsed, 400, 100) % 100).toBe(0);
  });

  it("jumps straight to the value with no duration", () => {
    expect(tweenValue(10, 20, 0, 0)).toBe(20);
  });
});
