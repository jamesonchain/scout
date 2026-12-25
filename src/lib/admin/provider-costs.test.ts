import { describe, expect, it } from "vitest";
import { buildProfitCsv } from "./profit-csv";
import { profitWindow, summarizeProfit, type ProfitOrder } from "./profit";
import { creemPayoutDay, creemPayoutFeeCents, creemProviderCosts } from "./provider-costs";

const order = (paidAt: string, over: Partial<ProfitOrder> = {}): ProfitOrder => ({
  orderId: `tran_${paidAt}`,
  paidAt: new Date(paidAt),
  currency: "usd",
  planId: "agency",
  grossCents: 14_900,
  refundedCents: 0,
  chargebackCents: 0,
  feeCents: 621,
  provider: "creem",
  ...over,
});

describe("creemPayoutDay", () => {
  it("pays the 1st to the 14th on the 15th, and the rest on the 1st of next month", () => {
    expect(creemPayoutDay(new Date("2026-12-14T23:59:00Z"))).toBe("2026-12-15");
    expect(creemPayoutDay(new Date("2026-12-15T00:00:00Z"))).toBe("2027-01-01");
    expect(creemPayoutDay(new Date("2026-12-31T12:00:00Z"))).toBe("2027-01-01");
  });
});

describe("creemPayoutFeeCents", () => {
  it("charges 1% or $7, whichever is higher", () => {
    expect(creemPayoutFeeCents(14_279)).toBe(700);
    expect(creemPayoutFeeCents(100_000)).toBe(1000);
    expect(creemPayoutFeeCents(0)).toBe(0);
  });
});

describe("creemProviderCosts", () => {
  it("estimates one payout fee per payout date and $25 per chargeback", () => {
    const costs = creemProviderCosts([
      order("2026-12-20T10:00:00Z"),
      order("2026-12-28T10:00:00Z", { chargebackCents: 14_900 }),
      order("2027-01-03T10:00:00Z"),
      order("2026-12-21T10:00:00Z", { provider: "polar" }),
    ]);
    expect(costs).toEqual([
      { label: "Creem payout fees", detail: "Estimated: 2 payouts at 1% or $7, whichever is higher", amountCents: 1400 },
      { label: "Creem chargeback fees", detail: "1 chargeback at $25", amountCents: 2500 },
    ]);
  });

  it("carries a balance under $50 to the next payout", () => {
    const small = { grossCents: 1900, feeCents: 114, planId: "topup" };
    const costs = creemProviderCosts([order("2026-12-02T10:00:00Z", small), order("2026-12-20T10:00:00Z", small), order("2027-01-05T10:00:00Z", small)]);
    expect(costs).toEqual([{ label: "Creem payout fees", detail: "Estimated: 1 payout at 1% or $7, whichever is higher", amountCents: 700 }]);
  });

  it("is empty without Creem orders", () => {
    expect(creemProviderCosts([order("2026-12-20T10:00:00Z", { provider: "polar" })])).toEqual([]);
  });

  it("counts in the costs, net profit and CSV", () => {
    const orders = [order("2026-12-20T10:00:00Z")];
    const providerCosts = creemProviderCosts(orders);
    const summary = summarizeProfit({ orders, apiCosts: [], manualCosts: [], providerCosts });
    expect(summary.providerCostsCents).toBe(700);
    expect(summary.totalCostsCents).toBe(700);
    expect(summary.netProfitCents).toBe(14_900 - 621 - 700);
    const window = profitWindow("2026-12-20", "2026-12-31", new Date("2026-12-31T12:00:00Z"));
    const csv = buildProfitCsv({ window, generatedAt: new Date("2026-12-31T12:00:00Z"), orders, apiCosts: [], providerCosts, manualCosts: [], summary });
    expect(csv).toContain("2026-12-20 to 2026-12-31,payment_provider,Creem payout fees,\"Estimated: 1 payout at 1% or $7, whichever is higher\",USD,7");
    expect(csv).toContain("payment_provider_costs,7");
    expect(csv).toContain("order_id,date,currency,gross_amount,refunds,chargebacks,payment_processing_fees,net");
  });
});
