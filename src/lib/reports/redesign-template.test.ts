import { describe, expect, it } from "vitest";
import { redesignCopySchema } from "./redesign-copy";
import { templateRedesignCopy } from "./redesign-template";

describe("templateRedesignCopy", () => {
  it("writes valid preview copy from the listing alone", () => {
    const copy = templateRedesignCopy({ businessName: "Paul Calder Dental", category: "Dentist", city: "Leeds" });
    expect(redesignCopySchema.parse(copy)).toEqual(copy);
    expect(copy.headline).toBe("Dentists in Leeds");
    expect(copy.subheadline).toContain("Paul Calder Dental");
    expect(copy.services).toHaveLength(3);
    expect(copy.trustLine).toBe("");
  });

  it("falls back to the name when the trade and city are unknown", () => {
    const copy = templateRedesignCopy({ businessName: "Acme", category: null, city: null });
    expect(copy.headline).toBe("Acme");
    expect(redesignCopySchema.safeParse(copy).success).toBe(true);
  });

  it("stays inside the layout's limits for long names", () => {
    const copy = templateRedesignCopy({ businessName: "A".repeat(200), category: "Some very long trade name ".repeat(5), city: "Llanfairpwllgwyngyll" });
    expect(redesignCopySchema.safeParse(copy).success).toBe(true);
  });
});
