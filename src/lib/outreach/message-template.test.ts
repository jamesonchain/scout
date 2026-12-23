import { describe, expect, it } from "vitest";
import { MESSAGE_LIMITS } from "@/config/outreach";
import { finalizeMessage } from "./finalize-message";
import { messageTemplate } from "./message-template";

const base = {
  sender: { name: "Ada Lee", service: "web_design" as const, businessName: "Lee Studio", priceRange: "$800 to $2,000" },
  business: { name: "Beauty Hair Salon", category: "Hair salon", city: "Lagos", rating: 4.7, reviewCount: 1, hasWebsite: false },
  healthScore: null,
  issues: [],
};

describe("messageTemplate", () => {
  it("pitches a first website to a business without one", () => {
    const copy = messageTemplate(base);
    expect(copy.opener).toContain("found Beauty Hair Salon on Google but no website");
    expect(copy.callScript.opening).toContain("Ada Lee from Lee Studio");
    expect(copy.callScript.priceAnswer).toContain("$800 to $2,000");
  });

  it("names the top issue when the site has one", () => {
    const copy = messageTemplate({
      ...base,
      business: { ...base.business, hasWebsite: true },
      issues: [{ code: "slow", category: "speed", severity: "high", title: "Slow on phones", description: "", fix: "" }],
    });
    expect(copy.opener).toContain("noticed slow on phones");
    expect(copy.callScript.offer).toContain("For a business in Lagos");
  });

  it("offers a free look when no price is set", () => {
    expect(messageTemplate({ ...base, sender: { ...base.sender, priceRange: null } }).callScript.priceAnswer).toContain("fixed price");
  });

  it("fits a text message once finished, even for a long name", () => {
    const copy = messageTemplate({ ...base, business: { ...base.business, name: "The Very Long Named Unisex Hair and Beauty Salon of Lekki Phase One" } });
    expect(copy.opener.length).toBeLessThanOrEqual(MESSAGE_LIMITS.body);
    const finished = finalizeMessage(copy.opener, { reportUrl: "https://tryscout.website/r/abcdefghij", senderName: "Ada Lee", businessName: "Lee Studio" });
    expect(finished.length).toBeLessThanOrEqual(MESSAGE_LIMITS.message);
  });
});
