import { describe, expect, it } from "vitest";
import {
  buildOutreachPrompt,
  NO_WEBSITE_SYSTEM_PROMPT,
  OUTREACH_SYSTEM_PROMPT,
  type OutreachPromptInput,
  outreachSystemPrompt,
} from "./prompt";

const input: OutreachPromptInput = {
  sender: { name: "Erin Lee", service: "web_design", businessName: "Lee Studio" },
  business: { name: "Riley's Roofing", category: "Roofer", city: "Austin", rating: 4.62, reviewCount: 88 },
  healthScore: 41,
  issues: [
    {
      code: "no_viewport_meta",
      category: "mobile",
      severity: "critical",
      title: "Not built for phones",
      description: "The page shrinks to a tiny desktop layout on phones.",
      fix: "Add a viewport tag and a responsive layout.",
    },
  ],
};

describe("buildOutreachPrompt", () => {
  it("includes the business facts", () => {
    const prompt = buildOutreachPrompt(input);
    expect(prompt).toContain("Business: Riley's Roofing");
    expect(prompt).toContain("City: Austin");
    expect(prompt).toContain("Google rating: 4.6 from 88 reviews");
    expect(prompt).toContain("41 out of 100");
  });

  it("describes the sender and their service", () => {
    const prompt = buildOutreachPrompt(input);
    expect(prompt).toContain("Sender name: Erin Lee");
    expect(prompt).toContain("Sender's business: Lee Studio");
    expect(prompt).toContain("Sender sells: Website design");
  });

  it("lists issues with severity, meaning and fix", () => {
    const prompt = buildOutreachPrompt(input);
    expect(prompt).toContain("1. [critical, mobile] Not built for phones");
    expect(prompt).toContain("What it means: The page shrinks");
    expect(prompt).toContain("Fix: Add a viewport tag");
  });

  it("leaves out unknown facts", () => {
    const prompt = buildOutreachPrompt({
      ...input,
      sender: { name: "Erin", service: null, businessName: "Erin" },
      business: { name: "Shop", category: null, city: null, rating: null, reviewCount: null },
      healthScore: null,
    });
    expect(prompt).not.toMatch(/City:|Category:|rating|health score|Sender's business|Sender sells/);
  });

  it("passes on the sender's price range only when there is one", () => {
    expect(buildOutreachPrompt({ ...input, sender: { ...input.sender, priceRange: "$800 to $2,000" } })).toContain(
      "Sender's price range: $800 to $2,000",
    );
    expect(buildOutreachPrompt(input)).not.toContain("price range");
  });

  it("pitches a first site to a business with no website, with no audit", () => {
    const prompt = buildOutreachPrompt({
      ...input,
      business: { ...input.business, hasWebsite: false },
      healthScore: null,
      issues: [],
    });
    expect(prompt).toContain("Website: none found");
    expect(prompt).not.toMatch(/Audit findings|No serious problems/);
  });

  it("handles a site with no serious issues", () => {
    expect(buildOutreachPrompt({ ...input, issues: [] })).toContain("No serious problems were found");
  });
});

describe("OUTREACH_SYSTEM_PROMPT", () => {
  it("asks for the placeholders Scout fills", () => {
    expect(OUTREACH_SYSTEM_PROMPT).toContain("{{report_link}}");
    expect(OUTREACH_SYSTEM_PROMPT).toContain("{{sender_name}}");
  });

  it("forbids invented facts", () => {
    expect(OUTREACH_SYSTEM_PROMPT).toMatch(/Never invent facts/);
    // The audit or a mockup is a preview; the work itself is paid.
    for (const prompt of [OUTREACH_SYSTEM_PROMPT, NO_WEBSITE_SYSTEM_PROMPT]) expect(prompt).toMatch(/Never offer the website, a redesign or the fixes for free/);
  });
});

describe("outreachSystemPrompt", () => {
  it("chooses the first site prompt only for businesses with no website", () => {
    expect(outreachSystemPrompt({ business: { ...input.business, hasWebsite: false } })).toBe(NO_WEBSITE_SYSTEM_PROMPT);
    expect(outreachSystemPrompt(input)).toBe(OUTREACH_SYSTEM_PROMPT);
  });

  it("keeps the first site prompt free of report links", () => {
    expect(NO_WEBSITE_SYSTEM_PROMPT).not.toContain("{{report_link}}");
    expect(NO_WEBSITE_SYSTEM_PROMPT).toContain("{{sender_name}}");
    expect(NO_WEBSITE_SYSTEM_PROMPT).toMatch(/Never mock or shame/);
  });
});
