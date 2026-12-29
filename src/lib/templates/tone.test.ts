import { describe, expect, it } from "vitest";
import { defaultTone } from "./tone";

describe("defaultTone", () => {
  it("is Formal for law firms, clinics and finance", () => {
    expect(defaultTone("lawyers", null)).toBe("formal");
    expect(defaultTone("dentist", "Dentist")).toBe("formal");
    expect(defaultTone(null, "Medical clinic")).toBe("formal");
    expect(defaultTone("financial advisors", null)).toBe("formal");
    expect(defaultTone("accountants", "Tax preparation")).toBe("formal");
  });

  it("is Friendly for salons, restaurants and shops", () => {
    expect(defaultTone("Hair salons", "Beauty clinic")).toBe("friendly");
    expect(defaultTone("restaurants", "Pizza")).toBe("friendly");
    expect(defaultTone("clothing", "Boutique")).toBe("friendly");
  });

  it("is Friendly when Scout knows nothing about the business", () => {
    expect(defaultTone(null, null)).toBe("friendly");
    expect(defaultTone("handmade candles", null)).toBe("friendly");
  });
});
