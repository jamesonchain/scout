import { describe, expect, it } from "vitest";
import { microToCents, orderNetCents, profitWindow, summarizeProfit, type ProfitOrder } from "./profit";

const order = (over: Partial<ProfitOrder> = {}): ProfitOrder => ({
  orderId: "polar_1",
  paidAt: new Date("2026-12-21T10:00:00Z"),
  currency: "usd",
  planId: "starter",
  grossCents: 2900,
  refundedCents: 0,
  chargebackCents: 0,
  feeCents: 156,
  ...over,
});

describe("profitWindow", () => {
  const now = new Date("2026-12-24T15:30:00Z");

  it("defaults to the contest start through today, in UTC", () => {
    const w = profitWindow(undefined, undefined, now);
    expect(w.from).toBe("2026-12-20");
    expect(w.to).toBe("2026-12-24");
    expect(w.start.toISOString()).toBe("2026-12-20T00:00:00.000Z");
    expect(w.end.toISOString()).toBe("2026-12-25T00:00:00.000Z");
  });

  it("accepts a custom range", () => {
    const w = profitWindow("2026-12-21", "2026-12-22", now);
    expect([w.from, w.to]).toEqual(["2026-12-21", "2026-12-22"]);
  });

  it("ignores malformed and impossible dates", () => {
    expect(profitWindow("21/12/2026", "2026-02-30", now)).toMatchObject({ from: "2026-12-20", to: "2026-12-24" });
  });

  it("falls back to the default when the range is reversed", () => {
    expect(profitWindow("2026-12-23", "2026-12-21", now)).toMatchObject({ from: "2026-12-20", to: "2026-12-24" });
  });
});

describe("microToCents", () => {
  it("rounds micro-dollars to cents", () => {
    expect(microToCents(2_000)).toBe(0);
    expect(microToCents(5_000)).toBe(1);
    expect(microToCents(1_234_567)).toBe(123);
  });
});

describe("orderNetCents", () => {
  it("takes refunds, chargebacks and fees off the gross", () => {
    expect(orderNetCents(order({ refundedCents: 1000, chargebackCents: 500, feeCents: 156 }))).toBe(2900 - 1000 - 500 - 156);
  });
});

describe("summarizeProfit", () => {
  const summary = summarizeProfit({
    orders: [order(), order({ orderId: "polar_2", grossCents: 4900, feeCents: 236, refundedCents: 4900 }), order({ orderId: "polar_3", chargebackCents: 2900 })],
    apiCosts: [
      { provider: "context_dev", label: "Context.dev", calls: 40, costMicroUsd: 1_500_000 },
      { provider: "ai", label: "AI (Gemini)", calls: 12, costMicroUsd: 254_321 },
    ],
    manualCosts: [{ id: "m1", incurredOn: "2026-12-21", category: "ads", description: "Launch ads", currency: "usd", amountCents: 2000 }],
  });

  it("adds up the order money", () => {
    expect(summary).toMatchObject({
      orderCount: 3,
      refundCount: 1,
      chargebackCount: 1,
      grossCents: 2900 + 4900 + 2900,
      refundsCents: 4900,
      chargebacksCents: 2900,
      feesCents: 156 + 236 + 156,
    });
    expect(summary.netRevenueCents).toBe(10700 - 4900 - 2900 - 548);
  });

  it("subtracts api and manual costs for net profit", () => {
    expect(summary.apiCostsCents).toBe(175);
    expect(summary.manualCostsCents).toBe(2000);
    expect(summary.totalCostsCents).toBe(2175);
    expect(summary.netProfitCents).toBe(summary.netRevenueCents - 2175);
  });

  it("lists the currencies seen", () => {
    expect(summary.currencies).toEqual(["usd"]);
  });

  it("is all zeros with no data", () => {
    expect(summarizeProfit({ orders: [], apiCosts: [], manualCosts: [] })).toMatchObject({ netProfitCents: 0, orderCount: 0 });
  });
});
