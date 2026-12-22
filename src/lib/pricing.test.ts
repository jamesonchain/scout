import { describe, expect, it } from "vitest";
import { getPlan } from "@/config/plans";
import { costPerLeadCents, planPriceParts, proYearlySavingsCents, proYearlySavingsLabel } from "./pricing";

describe("proYearlySavingsCents", () => {
  it("is twelve months of Pro less the yearly price", () => {
    expect(proYearlySavingsCents()).toBe(4900 * 12 - 39000);
    expect(proYearlySavingsLabel()).toBe("Save $198 a year");
  });
});

describe("planPriceParts", () => {
  it("formats one time and recurring prices", () => {
    expect(planPriceParts(getPlan("starter"))).toEqual({ amount: "$29", suffix: "once" });
    expect(planPriceParts(getPlan("pro_monthly"))).toEqual({ amount: "$49", suffix: "/month" });
    expect(planPriceParts(getPlan("pro_yearly"))).toEqual({ amount: "$390", suffix: "/year" });
  });
});

describe("costPerLeadCents", () => {
  it("divides price by leads", () => {
    expect(costPerLeadCents(getPlan("starter"))).toBe(29);
    expect(costPerLeadCents(getPlan("agency"))).toBe(15);
    expect(costPerLeadCents(getPlan("pro_monthly"))).toBe(12);
  });
});
