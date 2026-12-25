import { describe, expect, it } from "vitest";
import { CHAINS } from "@/config/chains";
import { chainBrand } from "./chains";

describe("chainBrand", () => {
  it("finds the brands named in the brief by their branch names", () => {
    expect(chainBrand({ name: "KFC", domain: null, city: "Lagos" })).toBe("KFC");
    expect(chainBrand({ name: "KFC Adeola Odeku", domain: null, city: "Lagos" })).toBe("KFC");
    expect(chainBrand({ name: "Kentucky Fried Chicken", domain: null })).toBe("KFC");
    expect(chainBrand({ name: "Domino's Pizza - Lekki", domain: null })).toBe("Domino's");
    expect(chainBrand({ name: "Chicken Republic Ikeja", domain: null })).toBe("Chicken Republic");
    expect(chainBrand({ name: "ShopRite Lekki", domain: null })).toBe("Shoprite");
    expect(chainBrand({ name: "GTBank", domain: null })).toBe("GTBank");
    expect(chainBrand({ name: "Zenith Bank Plc", domain: null })).toBe("Zenith Bank");
    expect(chainBrand({ name: "MTN Office", domain: null })).toBe("MTN");
    expect(chainBrand({ name: "Airtel Experience Centre", domain: null })).toBe("Airtel");
  });

  it("knows a branch by its corporate website", () => {
    expect(chainBrand({ name: "Restaurant", domain: "kfc.ng" })).toBe("KFC");
    expect(chainBrand({ name: "Store 112", domain: "stores.tesco.com" })).toBe("Tesco");
  });

  it("uses OpenStreetMap's brand tag for brands not on the list", () => {
    expect(chainBrand({ name: "Mega Chicken Ajah", domain: null, brand: "Mega Chicken" })).toBe("Mega Chicken");
  });

  it("keeps independent businesses", () => {
    expect(chainBrand({ name: "Leila Restaurant", domain: null, city: "Lagos" })).toBeNull();
    expect(chainBrand({ name: "JDS Electrical & Plumbing", domain: "jdselectrical.co.uk", city: "Manchester" })).toBeNull();
    expect(chainBrand({ name: "Kfcakes Bakery", domain: null })).toBeNull();
    expect(chainBrand({ name: "Mtn View Dental", domain: null })).toBeNull();
  });

  it("only counts a common-word brand when the rest is branch words or the city", () => {
    expect(chainBrand({ name: "Total Filling Station", domain: null })).toBe("TotalEnergies");
    expect(chainBrand({ name: "Shell Lekki", domain: null, city: "Lekki" })).toBe("Shell");
    expect(chainBrand({ name: "Spar", domain: null })).toBe("Spar");
    expect(chainBrand({ name: "Total Fitness Gym", domain: null })).toBeNull();
    expect(chainBrand({ name: "Shell Beauty Studio", domain: null })).toBeNull();
    expect(chainBrand({ name: "Target Plumbing", domain: null })).toBeNull();
    expect(chainBrand({ name: "Three Sisters Kitchen", domain: null })).toBeNull();
    expect(chainBrand({ name: "Game Changers Barbershop", domain: null })).toBeNull();
  });

  it("keeps the list tidy: lower case names, no duplicate brands", () => {
    const brands = CHAINS.map((c) => c.brand);
    expect(new Set(brands).size).toBe(brands.length);
    for (const chain of CHAINS) for (const name of chain.names) expect(name).toMatch(/^[a-z0-9 ]+$/);
  });
});
