import { describe, expect, it } from "vitest";
import { buildRedesignPrompt, modelRedesignCopySchema, redesignCopySchema } from "./redesign-copy";

const valid = {
  headline: "Denver roofing done right",
  subheadline: "Repairs, replacements and gutters for Denver homes, from a local crew.",
  ctaLabel: "Get a free quote",
  services: [
    { title: "Roof repair", description: "Leaks and storm damage fixed fast." },
    { title: "Roof replacement", description: "Full replacements with quality shingles." },
    { title: "Gutters", description: "Seamless gutters installed and repaired." },
  ],
  trustLine: "",
};

describe("redesignCopySchema", () => {
  it("accepts well formed copy and trims it", () => {
    const parsed = redesignCopySchema.parse({ ...valid, headline: "  Denver roofing done right " });
    expect(parsed.headline).toBe("Denver roofing done right");
  });

  it("requires exactly three services", () => {
    expect(redesignCopySchema.safeParse({ ...valid, services: valid.services.slice(0, 2) }).success).toBe(false);
    expect(redesignCopySchema.safeParse({ ...valid, services: [...valid.services, valid.services[0]] }).success).toBe(false);
  });

  it("rejects copy too long to fit the layout", () => {
    expect(redesignCopySchema.safeParse({ ...valid, headline: "x".repeat(71) }).success).toBe(false);
    expect(redesignCopySchema.safeParse({ ...valid, ctaLabel: "x".repeat(25) }).success).toBe(false);
  });
});

describe("buildRedesignPrompt", () => {
  it("includes the facts and the site text", () => {
    const prompt = buildRedesignPrompt({
      businessName: "Riley's Roofing",
      category: "Roofer",
      city: "Denver",
      siteText: "We fix roofs.",
    });
    expect(prompt).toContain("Business name: Riley's Roofing");
    expect(prompt).toContain("Category: Roofer");
    expect(prompt).toContain("City: Denver");
    expect(prompt).toContain('"""\nWe fix roofs.\n"""');
  });

  it("leaves out unknown facts and says when the site could not be read", () => {
    const prompt = buildRedesignPrompt({ businessName: "Acme", category: null, city: null, siteText: "  " });
    expect(prompt).not.toContain("Category:");
    expect(prompt).not.toContain("City:");
    expect(prompt).toContain("could not be read");
  });
});

describe("modelRedesignCopySchema", () => {
  it("clips copy that runs long instead of rejecting it", () => {
    const parsed = modelRedesignCopySchema.parse({
      ...valid,
      trustLine: "Family owned and operated in the greater Denver metro area since nineteen ninety eight",
    });
    expect(parsed.trustLine.length).toBeLessThanOrEqual(70);
    expect(parsed.trustLine.startsWith("Family owned and operated")).toBe(true);
    expect(redesignCopySchema.safeParse(parsed).success).toBe(true);
  });

  it("keeps the first three services and defaults a missing trust line", () => {
    const { trustLine: _omit, ...rest } = valid;
    void _omit;
    const parsed = modelRedesignCopySchema.parse({ ...rest, services: [...valid.services, valid.services[0]] });
    expect(parsed.services).toHaveLength(3);
    expect(parsed.trustLine).toBe("");
  });

  it("still rejects copy with too few services", () => {
    expect(modelRedesignCopySchema.safeParse({ ...valid, services: valid.services.slice(0, 2) }).success).toBe(false);
  });
});
