import { describe, expect, it } from "vitest";
import { issuePath, proposalFormSchema, type ProposalFormInput } from "./schema";

const form: ProposalFormInput = {
  title: "Website redesign for Riley's Roofing",
  summary: "A faster, mobile friendly site.",
  items: [
    { title: "Design", description: "Homepage and four inner pages", price: "1,800" },
    { title: "Build", description: "", price: "1200.50" },
  ],
  timeline: "Four weeks from kickoff",
  terms: "50% upfront",
  validDays: "14",
};

describe("proposalFormSchema", () => {
  it("parses prices and totals the scope", () => {
    const parsed = proposalFormSchema.parse(form);
    expect(parsed.scopeItems).toEqual([
      { title: "Design", description: "Homepage and four inner pages", priceCents: 180_000 },
      { title: "Build", priceCents: 120_050 },
    ]);
    expect(parsed.totalCents).toBe(300_050);
    expect(parsed.validDays).toBe(14);
  });

  it("stores empty optional text as nothing", () => {
    const parsed = proposalFormSchema.parse({ ...form, summary: " ", timeline: "", terms: "" });
    expect(parsed.summary).toBeNull();
    expect(parsed.timeline).toBeNull();
    expect(parsed.terms).toBeNull();
  });

  it("points at the item price that is wrong", () => {
    const result = proposalFormSchema.safeParse({ ...form, items: [form.items[0], { ...form.items[1], price: "abc" }] });
    expect(result.success).toBe(false);
    expect(issuePath(result.error!.issues[0].path)).toBe("items.1.price");
  });

  it("needs at least one item", () => {
    const result = proposalFormSchema.safeParse({ ...form, items: [] });
    expect(result.error?.issues[0].message).toBe("Add at least one item.");
  });

  it("limits how long a proposal stays open", () => {
    expect(proposalFormSchema.safeParse({ ...form, validDays: "0" }).success).toBe(false);
    expect(proposalFormSchema.safeParse({ ...form, validDays: "91" }).success).toBe(false);
  });

  it("accepts a free item", () => {
    const parsed = proposalFormSchema.parse({ ...form, items: [{ title: "Audit call", description: "", price: "0" }] });
    expect(parsed.totalCents).toBe(0);
  });
});
