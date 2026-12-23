import { describe, expect, it } from "vitest";
import { buildProfitCsv, dollars, profitCsvFilename } from "./profit-csv";
import { profitWindow, summarizeProfit, type ProfitOrder } from "./profit";

const orders: ProfitOrder[] = [
  {
    orderId: "9f1c2d3e-polar",
    paidAt: new Date("2026-12-21T10:00:00Z"),
    currency: "usd",
    planId: "starter",
    grossCents: 2900,
    refundedCents: 0,
    chargebackCents: 0,
    feeCents: 156,
  },
  {
    orderId: "7a8b9c0d-polar",
    paidAt: new Date("2026-12-22T09:00:00Z"),
    currency: "usd",
    planId: "pro_monthly",
    grossCents: 4900,
    refundedCents: 4900,
    chargebackCents: 0,
    feeCents: 236,
  },
];
const apiCosts = [{ provider: "context_dev", label: "Context.dev", calls: 40, costMicroUsd: 1_500_000 }];
const manualCosts = [
  { id: "m1", incurredOn: "2026-12-21", category: "ads", description: "=HYPERLINK(\"x\")", currency: "usd", amountCents: 2000 },
];
const window = profitWindow(undefined, undefined, new Date("2026-12-24T12:00:00Z"));
const summary = summarizeProfit({ orders, apiCosts, manualCosts });
const csv = buildProfitCsv({ window, generatedAt: new Date("2026-12-24T12:00:00Z"), orders, apiCosts, manualCosts, summary });
const lines = csv.trimEnd().split("\r\n");

describe("dollars", () => {
  it("converts cents to a number of dollars", () => {
    expect(dollars(2900)).toBe(29);
    expect(dollars(1250)).toBe(12.5);
    expect(dollars(-156)).toBe(-1.56);
  });
});

describe("buildProfitCsv", () => {
  it("states the contest window", () => {
    expect(lines).toContain("window_start,2026-12-20");
    expect(lines).toContain("window_end,2026-12-24");
  });

  it("has the order columns in report order", () => {
    expect(lines).toContain("order_id,date,currency,gross_amount,refunds,chargebacks,payment_processing_fees,net");
    expect(lines).toContain("9f1c2d3e-polar,2026-12-21,USD,29,0,0,1.56,27.44");
    expect(lines).toContain("7a8b9c0d-polar,2026-12-22,USD,49,49,0,2.36,-2.36");
  });

  it("lists api and manual costs in their own section", () => {
    const costs = lines.indexOf("COSTS");
    expect(costs).toBeGreaterThan(lines.indexOf("ORDERS"));
    expect(lines).toContain("2026-12-20 to 2026-12-24,api,Context.dev,40 calls,USD,1.5");
    expect(lines.some((l) => l.startsWith("2026-12-21,manual,Ads,"))).toBe(true);
  });

  it("neutralises spreadsheet formulas in descriptions", () => {
    expect(csv).toContain(`"'=HYPERLINK(""x"")"`);
  });

  it("ends with net profit", () => {
    const net = (29 + 49 - 49 - 1.56 - 2.36) - 1.5 - 20;
    expect(lines.at(-1)).toBe(`net_profit,${Math.round(net * 100) / 100}`);
  });

  it("never contains an email address", () => {
    expect(csv).not.toMatch(/@/);
  });
});

describe("profitCsvFilename", () => {
  it("names the window", () => {
    expect(profitCsvFilename(window)).toBe("scout-profit-2026-12-20-to-2026-12-24.csv");
  });
});
