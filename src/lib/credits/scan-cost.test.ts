import { describe, expect, it } from "vitest";
import { creditCostLabel, scanCreditCost } from "./scan-cost";

describe("scanCreditCost", () => {
  it("charges one credit for each locked lead with a website", () => {
    expect(
      scanCreditCost([
        { unlocked: false, website: "https://a.com" },
        { unlocked: false, website: "https://b.com" },
        { unlocked: true, website: "https://c.com" },
        { unlocked: false, website: null },
        { unlocked: false, website: "https://kfc.ng", chain: "KFC" },
      ]),
    ).toBe(2);
  });

  it("is free when nothing needs unlocking", () => {
    expect(scanCreditCost([])).toBe(0);
    expect(scanCreditCost([{ unlocked: true, website: "https://a.com" }])).toBe(0);
  });
});

describe("creditCostLabel", () => {
  it("says the cost in plain words", () => {
    expect(creditCostLabel(0)).toBe("Free: already unlocked");
    expect(creditCostLabel(1)).toBe("Uses 1 credit");
    expect(creditCostLabel(25)).toBe("Uses 25 credits");
  });
});
