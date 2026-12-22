import { describe, expect, it } from "vitest";
import { PLANS, getPlan, planDisplayName } from "@/config/plans";

describe("plans", () => {
  it("matches the published pricing", () => {
    const summary = Object.fromEntries(
      PLANS.map((p) => [p.id, [p.priceCents, p.interval, p.credits, p.seats]]),
    );
    expect(summary).toEqual({
      trial: [0, "one_time", 5, 1],
      starter: [2900, "one_time", 100, 1],
      pro_monthly: [4900, "monthly", 400, 1],
      pro_yearly: [39000, "yearly", 400, 1],
      agency: [14900, "one_time", 1000, 3],
      topup: [1900, "one_time", 100, 1],
    });
  });

  it("only watermarks the free trial", () => {
    expect(PLANS.filter((p) => p.features.watermark).map((p) => p.id)).toEqual(["trial"]);
  });

  it("gives white label to Pro and Agency only", () => {
    expect(PLANS.filter((p) => p.features.whiteLabel).map((p) => p.id)).toEqual([
      "pro_monthly",
      "pro_yearly",
      "agency",
    ]);
  });

  it("marks only the top up as a credit pack", () => {
    expect(PLANS.filter((p) => p.isTopUp).map((p) => p.id)).toEqual(["topup"]);
  });

  it("throws on an unknown plan id", () => {
    // @ts-expect-error testing a runtime guard
    expect(() => getPlan("enterprise")).toThrow(/Unknown plan/);
  });
});

describe("planDisplayName", () => {
  it("names the free trial when there is no plan", () => {
    expect(planDisplayName(null)).toBe("Free trial");
  });

  it("names known plans", () => {
    expect(planDisplayName("agency")).toBe("Agency");
  });

  it("falls back for retired plan ids", () => {
    expect(planDisplayName("legacy_2025")).toBe("Paid plan");
  });
});
