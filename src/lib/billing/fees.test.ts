import { describe, expect, it } from "vitest";
import { estimateProviderFeeCents } from "./fees";

describe("estimateProviderFeeCents", () => {
  it("charges the percentage plus the fixed fee", () => {
    expect(estimateProviderFeeCents(2900)).toBe(156);
    expect(estimateProviderFeeCents(39000)).toBe(1600);
  });

  it("rounds to whole cents", () => {
    expect(estimateProviderFeeCents(1913, { basisPoints: 400, fixedCents: 0 })).toBe(77);
  });

  it("costs nothing for free orders", () => {
    expect(estimateProviderFeeCents(0)).toBe(0);
  });
});
