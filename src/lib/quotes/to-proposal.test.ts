import { describe, expect, it } from "vitest";
import { proposalFormSchema } from "@/lib/proposals/schema";
import { priceQuote } from "./quote";
import type { QuoteLine } from "./scope";
import { paymentTermsLine, quoteToProposal, spreadTotal } from "./to-proposal";

const line = (title: string, hours: number, priceCents: number | null = null): QuoteLine => ({ id: title, title, description: `${title} work`, hours, priceCents });
const convert = (lines: QuoteLine[], opts: { rateCents: number; minimumCents?: number }, paymentTerms: "none" | "half_upfront" | "full_upfront" = "half_upfront", currency = "ngn") =>
  quoteToProposal({ quote: priceQuote(lines, opts), currency, businessName: "Bella Salon", service: "web_design", paymentTerms });

describe("quote to proposal", () => {
  it("makes one scope item per line at its price, saved by the proposal builder as is", () => {
    const form = convert([line("Starter website", 16), line("Contact form", 2)], { rateCents: 2_500_000 });
    expect(form.title).toBe("Website redesign for Bella Salon");
    expect(form.items).toEqual([
      { title: "Starter website", description: "Starter website work", price: "400000" },
      { title: "Contact form", description: "Contact form work", price: "50000" },
    ]);
    const saved = proposalFormSchema.parse(form);
    expect(saved.totalCents).toBe(45_000_000);
  });

  it("writes the payment terms out with amounts, then Scout's usual terms", () => {
    const form = convert([line("Starter website", 16), line("Contact form", 2)], { rateCents: 2_500_000 });
    expect(form.terms.split("\n")[0]).toBe("50% (₦225,000) is due to start, and the rest (₦225,000) on launch.");
    expect(form.terms).toContain("two rounds of revisions");
    expect(convert([line("Fix", 3)], { rateCents: 5_000 }, "full_upfront", "usd").terms.split("\n")[0]).toBe(
      "The full amount ($150) is due before work starts.",
    );
    expect(convert([line("Fix", 3)], { rateCents: 5_000 }, "none").terms).not.toMatch(/due to start|upfront|due before/);
  });

  it("shares the minimum project price across the lines so they add up to it", () => {
    const form = convert([line("A", 1), line("B", 2)], { rateCents: 10_000, minimumCents: 100_000 }, "none", "usd");
    expect(form.items.map((i) => i.price)).toEqual(["333.33", "666.67"]);
    expect(proposalFormSchema.parse(form).totalCents).toBe(100_000);
  });

  it("leaves out lines with no name or no price", () => {
    const form = convert([line("Kept", 2), line("  ", 3), line("Free", 0)], { rateCents: 5_000 });
    expect(form.items.map((i) => i.title)).toEqual(["Kept"]);
  });
});

describe("spreadTotal", () => {
  it("always adds up to the total exactly", () => {
    expect(spreadTotal([1, 1, 1], 100)).toEqual([34, 33, 33]);
    expect(spreadTotal([0, 0], 101)).toEqual([51, 50]);
    expect(spreadTotal([], 100)).toEqual([]);
  });
});

describe("paymentTermsLine", () => {
  it("splits an odd amount so the two parts add up", () => {
    expect(paymentTermsLine("half_upfront", 1_001, "usd")).toBe("50% ($5.01) is due to start, and the rest ($5) on launch.");
    expect(paymentTermsLine("none", 1_000, "usd")).toBeNull();
  });
});
