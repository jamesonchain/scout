import { describe, expect, it } from "vitest";
import { currencyForCountry, currencySymbol, formatCurrency } from "./currency";

/** Intl puts narrow no-break spaces in some formats; compare with plain spaces. */
const plain = (text: string) => text.replace(/[\u00a0\u202f]/g, " ");

describe("currency", () => {
  it("formats amounts the way each currency's country writes them", () => {
    expect(formatCurrency(125_000_00, "usd")).toBe("$125,000");
    expect(formatCurrency(98_050, "gbp")).toBe("£980.50");
    expect(formatCurrency(45_000_000, "ngn")).toBe("₦450,000");
    expect(formatCurrency(12_500_000, "inr")).toBe("₹1,25,000");
    expect(plain(formatCurrency(1_250_00, "kes"))).toBe("Ksh 1,250");
    expect(plain(formatCurrency(98_050, "zar"))).toBe("R 980,50");
    expect(formatCurrency(1_250_00, "eur")).toBe("€1,250");
  });

  it("falls back to US dollars for a currency it doesn't list", () => {
    expect(formatCurrency(1_000, "xyz")).toBe("$10");
  });

  it("picks the currency of the person's country", () => {
    expect(currencyForCountry("NG")).toBe("ngn");
    expect(currencyForCountry("gb")).toBe("gbp");
    expect(currencyForCountry("DE")).toBe("eur");
    expect(currencyForCountry("IE")).toBe("eur");
    expect(currencyForCountry("BR")).toBe("usd");
    expect(currencyForCountry(null)).toBe("usd");
  });

  it("gives the symbol for a price field", () => {
    expect(currencySymbol("usd")).toBe("$");
    expect(currencySymbol("ngn")).toBe("₦");
    expect(currencySymbol("ghs")).toBe("GH₵");
  });
});
