import { describe, expect, it } from "vitest";
import { buildMessagePrompt, MESSAGE_SYSTEM_PROMPT } from "./message-prompt";

const input = {
  sender: { name: "Ada Lee", service: "web_design" as const, businessName: "Lee Studio", priceRange: "$800 to $2,000" },
  business: { name: "Beauty Hair Salon", category: "Hair salon", city: "Lagos", rating: 4.7, reviewCount: 1, hasWebsite: false },
  healthScore: null,
  issues: [],
};

describe("message prompts", () => {
  it("keeps the lead's facts and asks for messages and a call script", () => {
    const prompt = buildMessagePrompt(input);
    expect(prompt).toContain("Business: Beauty Hair Salon");
    expect(prompt).toContain("Website: none found");
    expect(prompt).toContain("Sender's price range: $800 to $2,000");
    expect(prompt.endsWith("Write the opener, the two follow ups and the call script.")).toBe(true);
    expect(prompt).not.toContain("subject lines");
  });

  it("asks for the length limit and the price answer", () => {
    expect(MESSAGE_SYSTEM_PROMPT).toContain("at most 180 characters");
    expect(MESSAGE_SYSTEM_PROMPT).toContain("how much does it cost?");
  });
});
