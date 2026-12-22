import { describe, expect, it } from "vitest";
import { PAID_PLAN_IDS, PLAN_PRODUCT_ENV, isPaidPlanId } from "./billing";
import { PLANS } from "./plans";

describe("billing config", () => {
  it("covers every plan except the free trial", () => {
    expect([...PAID_PLAN_IDS].sort()).toEqual(
      PLANS.filter((p) => p.id !== "trial")
        .map((p) => p.id)
        .sort(),
    );
  });

  it("maps each paid plan to a distinct env variable", () => {
    expect(new Set(Object.values(PLAN_PRODUCT_ENV)).size).toBe(PAID_PLAN_IDS.length);
  });

  it("knows which ids can be bought", () => {
    expect(isPaidPlanId("pro_yearly")).toBe(true);
    expect(isPaidPlanId("trial")).toBe(false);
    expect(isPaidPlanId("enterprise")).toBe(false);
  });
});
