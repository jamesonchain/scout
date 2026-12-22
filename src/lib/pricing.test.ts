import { describe, expect, it } from "vitest";
import { getPlan } from "@/config/plans";
import { costPerLeadCents, planPriceParts, pricingSummary, proYearlySavingsCents, proYearlySavingsLabel } from "./pricing";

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

describe("pricingSummary", () => {
  it("reads every price from the config", () => {
    expect(pricingSummary()).toBe(
      "Start free with 5 leads. Starter $29 once for 100 leads, Pro $49 a month for 400 leads with white label and proposals, Agency $149 once for 1,000 leads and 3 seats.",
    );
  });
});
