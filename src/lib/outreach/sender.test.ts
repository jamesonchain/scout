import { describe, expect, it } from "vitest";
import { isSenderProfileComplete, ROLE_FALLBACK, senderWithDefaults } from "./sender";

const known = { userName: "Erin Tester", serviceType: "web_design", priceRange: "$800 to $2,000" };

describe("senderWithDefaults", () => {
  it("fills gaps from the account and onboarding, never the workspace name", () => {
    expect(senderWithDefaults(null, known)).toEqual({
      name: "Erin Tester",
      role: "web designer",
      studioName: null,
      city: null,
      service: "build simple, fast websites for local businesses",
      portfolioUrl: null,
      startingPrice: "$800 to $2,000",
      signature: null,
    });
  });

  it("prefers what the person saved", () => {
    const saved = {
      name: "Erin T.",
      role: "brand designer",
      studioName: "Northlight",
      city: "Portland",
      service: "brand sites",
      portfolioUrl: "https://n.example",
      startingPrice: "from $900",
      signature: "Call 555 0100",
    };
    expect(senderWithDefaults(saved, known)).toEqual(saved);
  });

  it("makes up no role when the person introduces themselves with a studio", () => {
    expect(senderWithDefaults({ name: "Erin", studioName: "Northlight" }, known).role).toBeNull();
  });

  it("takes the role from the onboarding answer, or a plain one", () => {
    expect(senderWithDefaults(null, { ...known, serviceType: "seo" }).role).toBe("SEO specialist");
    expect(senderWithDefaults(null, { ...known, serviceType: null }).role).toBe(ROLE_FALLBACK);
  });

  it("leaves the name and service blank when Scout doesn't know them", () => {
    const sender = senderWithDefaults(null, { userName: "  ", serviceType: null, priceRange: null });
    expect(sender.name).toBeNull();
    expect(sender.service).toBeNull();
  });
});

describe("isSenderProfileComplete", () => {
  it("needs a saved name and a role or studio", () => {
    expect(isSenderProfileComplete(null)).toBe(false);
    expect(isSenderProfileComplete({ name: "Erin", role: null, studioName: null })).toBe(false);
    expect(isSenderProfileComplete({ name: " ", role: "web designer" })).toBe(false);
    expect(isSenderProfileComplete({ name: "Erin", role: "web designer" })).toBe(true);
    expect(isSenderProfileComplete({ name: "Erin", studioName: "Northlight" })).toBe(true);
  });
});
