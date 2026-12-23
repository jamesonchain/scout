import { describe, expect, it } from "vitest";
import { REPORT_LINK_TOKEN, SENDER_NAME_TOKEN } from "@/config/outreach";
import { finalizeDraftBody } from "./finalize";
import type { OutreachPromptInput } from "./prompt";
import { outreachTemplate } from "./templates";

const issue = (title: string, fix: string) => ({
  code: title,
  category: "speed" as const,
  severity: "high" as const,
  title,
  description: "",
  fix,
});

const base: OutreachPromptInput = {
  sender: { name: "Ada Lee", service: "web_design", businessName: "Lee Studio", priceRange: "$800 to $2,000" },
  business: { name: "Gordon Dental", category: "Dentist", city: "Austin", rating: 4.8, reviewCount: 120, hasWebsite: true },
  healthScore: 42,
  issues: [issue("Slow on phones", "Compress the hero images."), issue("No online booking", "Add a booking button.")],
};

describe("outreachTemplate", () => {
  it("names the business, its city and the real issues, with the report link", () => {
    const copy = outreachTemplate(base);
    expect(copy.subjects).toHaveLength(5);
    expect(copy.emails.friendly).toContain("Gordon Dental in Austin");
    expect(copy.emails.friendly).toContain("- Slow on phones");
    expect(copy.emails.expert).toContain("- No online booking: add a booking button.");
    for (const body of [...Object.values(copy.emails), copy.followUps[0]]) expect(body).toContain(REPORT_LINK_TOKEN);
    expect(copy.emails.direct).toContain("$800 to $2,000");
  });

  it("pitches a first website when there is none", () => {
    const copy = outreachTemplate({ ...base, business: { ...base.business, hasWebsite: false }, issues: [] });
    expect(copy.emails.friendly).toContain("don't have a website yet");
    expect(copy.emails.friendly).toContain("120 reviews");
    expect(JSON.stringify(copy)).not.toContain(REPORT_LINK_TOKEN);
  });

  it("finishes like an AI draft, with no placeholders left", () => {
    const body = finalizeDraftBody(outreachTemplate(base).emails.friendly, {
      reportUrl: "https://tryscout.website/r/abc",
      senderName: "Ada Lee",
      businessName: "Lee Studio",
    });
    expect(body).toContain("https://tryscout.website/r/abc");
    expect(body).toContain("Ada Lee");
    expect(body).not.toContain(SENDER_NAME_TOKEN);
    expect(body).not.toMatch(/\{\{|\}\}/);
  });

  it("leaves the price out when none is set and clips long subjects", () => {
    const copy = outreachTemplate({
      ...base,
      sender: { ...base.sender, priceRange: null },
      business: { ...base.business, name: "A".repeat(120) },
    });
    expect(copy.emails.direct).not.toContain("Most projects");
    expect(copy.subjects.every((s) => s.length <= 80)).toBe(true);
  });
});
