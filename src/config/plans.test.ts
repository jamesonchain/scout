import { describe, expect, it } from "vitest";
import { PLANS, canExportLeads, getPlan, planDisplayName, planFeatures } from "@/config/plans";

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

describe("planFeatures", () => {
  it("returns the trial watermark for no plan or an unknown plan", () => {
    expect(planFeatures(null).watermark).toBe(true);
    expect(planFeatures("nope").watermark).toBe(true);
  });

  it("returns paid plan features", () => {
    expect(planFeatures("agency")).toEqual({ whiteLabel: true, proposals: true, watermark: false });
    expect(planFeatures("starter").watermark).toBe(false);
  });

  it("ignores top ups", () => {
    expect(planFeatures("topup")).toEqual(planFeatures(null));
  });
});

describe("plan descriptions", () => {
  it("state the real yearly price against twelve monthly payments", () => {
    const monthly = getPlan("pro_monthly").priceCents / 100;
    const yearly = getPlan("pro_yearly").priceCents / 100;
    expect(getPlan("pro_yearly").description).toContain(`$${yearly} instead of $${monthly * 12}`);
  });
});

describe("canExportLeads", () => {
  it("is part of every paid plan, not the free trial", () => {
    expect(canExportLeads(null)).toBe(false);
    expect(canExportLeads("trial")).toBe(false);
    expect(canExportLeads("topup")).toBe(false);
    for (const id of ["starter", "pro_monthly", "pro_yearly", "agency"]) expect(canExportLeads(id)).toBe(true);
  });
});
