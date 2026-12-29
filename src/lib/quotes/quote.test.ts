import { describe, expect, it } from "vitest";
import { lineAmount, priceQuote } from "./quote";
import type { QuoteLine } from "./scope";

const line = (id: string, hours: number, priceCents: number | null = null): QuoteLine => ({ id, title: id, description: "", hours, priceCents });

describe("priceQuote", () => {
  it("prices each line at hours × rate and adds them up", () => {
    const quote = priceQuote([line("a", 16), line("b", 2.5)], { rateCents: 5_000 });
    expect(quote.lines.map((l) => l.amountCents)).toEqual([80_000, 12_500]);
    expect(quote.hours).toBe(18.5);
    expect(quote.subtotalCents).toBe(92_500);
    expect(quote.totalCents).toBe(92_500);
    expect(quote.minimumApplied).toBe(false);
  });

  it("gives a range of ±20% in whole units", () => {
    const quote = priceQuote([line("a", 10)], { rateCents: 4_550 });
    expect(quote.totalCents).toBe(45_500);
    expect(quote.lowCents).toBe(36_400);
    expect(quote.highCents).toBe(54_600);
    expect(priceQuote([line("a", 1)], { rateCents: 1_234 })).toMatchObject({ lowCents: 1_000, highCents: 1_500 });
  });

  it("uses a line's own price instead of its hours", () => {
    const quote = priceQuote([line("a", 10), line("b", 99, 20_000)], { rateCents: 5_000 });
    expect(quote.lines[1]!.amountCents).toBe(20_000);
    expect(quote.totalCents).toBe(70_000);
    expect(quote.hours).toBe(10);
  });

  it("raises a small quote to the minimum project price, and keeps the range above it", () => {
    const quote = priceQuote([line("a", 4)], { rateCents: 5_000, minimumCents: 50_000 });
    expect(quote.subtotalCents).toBe(20_000);
    expect(quote.totalCents).toBe(50_000);
    expect(quote.minimumApplied).toBe(true);
    expect(quote.lowCents).toBe(50_000);
    expect(quote.highCents).toBe(60_000);
  });

  it("is zero without a rate or lines, never negative", () => {
    expect(priceQuote([line("a", 8)], { rateCents: 0 }).totalCents).toBe(0);
    expect(priceQuote([], { rateCents: 5_000 })).toMatchObject({ totalCents: 0, lowCents: 0, highCents: 0 });
    expect(lineAmount({ hours: -3, priceCents: null }, 5_000)).toBe(0);
  });

  it("rounds fractional hours to the minor unit", () => {
    expect(lineAmount({ hours: 1.333, priceCents: null }, 3_000)).toBe(3_999);
  });
});
