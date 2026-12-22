import { describe, expect, it } from "vitest";
import { buildOutreachPrompt, OUTREACH_SYSTEM_PROMPT, type OutreachPromptInput } from "./prompt";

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
  });
});
