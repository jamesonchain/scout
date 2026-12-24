import { describe, expect, it } from "vitest";
import { isSenderProfileComplete, senderWithDefaults } from "./sender";

const known = { userName: "Erin Tester", workspaceName: "Erin's workspace", serviceType: "web_design", priceRange: "$800 to $2,000" };

describe("senderWithDefaults", () => {
  it("fills gaps from the account and workspace", () => {
    expect(senderWithDefaults(null, known)).toEqual({
      name: "Erin Tester",
      studioName: "Erin's workspace",
      service: "build simple, fast websites for local businesses",
      portfolioUrl: null,
      startingPrice: "$800 to $2,000",
      signature: null,
    });
  });

  it("prefers what the person saved", () => {
    const saved = { name: "Erin T.", studioName: "Northlight", service: "brand sites", portfolioUrl: "https://n.example", startingPrice: "from $900", signature: "Call 555 0100" };
    expect(senderWithDefaults(saved, known)).toEqual(saved);
  });

  it("leaves the service blank for an unknown onboarding answer", () => {
    expect(senderWithDefaults(null, { ...known, serviceType: null }).service).toBeNull();
  });
});

describe("isSenderProfileComplete", () => {
  it("needs a name, a studio and what they do", () => {
    expect(isSenderProfileComplete(null)).toBe(false);
    expect(isSenderProfileComplete({ name: "Erin", studioName: "Northlight", service: null })).toBe(false);
    expect(isSenderProfileComplete({ name: "Erin", studioName: "Northlight", service: "websites" })).toBe(true);
  });
});
