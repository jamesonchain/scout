import { describe, expect, it } from "vitest";
import { resolvePlan } from "./resolve-plan";

describe("resolvePlan", () => {
  it("is the free trial with nothing bought", () => {
    expect(resolvePlan({ subscription: null, orders: [] })).toBeNull();
  });

  it("uses a paid one time plan", () => {
    expect(resolvePlan({ subscription: null, orders: [{ planId: "starter", status: "paid" }] })).toBe("starter");
  });

  it("keeps a partly refunded plan but drops a fully refunded one", () => {
    expect(resolvePlan({ subscription: null, orders: [{ planId: "agency", status: "partially_refunded" }] })).toBe(
      "agency",
    );
    expect(resolvePlan({ subscription: null, orders: [{ planId: "agency", status: "refunded" }] })).toBeNull();
  });

  it("ignores top ups and unpaid orders", () => {
    expect(
      resolvePlan({
        subscription: null,
        orders: [
          { planId: "topup", status: "paid" },
          { planId: "starter", status: "pending" },
        ],
      }),
    ).toBeNull();
  });

  it("uses an active, trialing or past due subscription", () => {
    for (const status of ["active", "trialing", "past_due"]) {
      expect(resolvePlan({ subscription: { planId: "pro_monthly", status }, orders: [] })).toBe("pro_monthly");
    }
  });

  it("drops a canceled or unpaid subscription", () => {
    for (const status of ["canceled", "unpaid", "incomplete", null]) {
      expect(resolvePlan({ subscription: { planId: "pro_yearly", status }, orders: [] })).toBeNull();
    }
  });

  it("does not treat subscription orders as one time plans", () => {
    expect(resolvePlan({ subscription: null, orders: [{ planId: "pro_monthly", status: "paid" }] })).toBeNull();
  });

  it("picks the best plan held", () => {
    expect(
      resolvePlan({
        subscription: { planId: "pro_monthly", status: "active" },
        orders: [{ planId: "starter", status: "paid" }],
      }),
    ).toBe("pro_monthly");
    expect(
      resolvePlan({
        subscription: { planId: "pro_monthly", status: "active" },
        orders: [{ planId: "agency", status: "paid" }],
      }),
    ).toBe("agency");
  });

  it("falls back to a one time plan when the subscription ends", () => {
    expect(
      resolvePlan({
        subscription: { planId: "pro_monthly", status: "canceled" },
        orders: [{ planId: "starter", status: "paid" }],
      }),
    ).toBe("starter");
  });
});
