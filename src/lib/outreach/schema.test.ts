import { describe, expect, it } from "vitest";
import { modelOutreachCopySchema, outreachCopySchema } from "./schema";

const longText = (words: number) => Array.from({ length: words }, (_, i) => `word${i}`).join(" ");

const valid = {
  subjects: ["Quick idea for Riley's site", "Your site on phones", "Riley's Roofing audit", "A faster homepage", "Noticed two things"],
  emails: { friendly: longText(30), direct: longText(30), expert: longText(30) },
  followUps: [longText(20), longText(20)],
};

describe("outreachCopySchema", () => {
  it("accepts a complete set", () => {
    expect(outreachCopySchema.parse(valid)).toEqual(valid);
  });

  it("requires exactly five subjects", () => {
    expect(outreachCopySchema.safeParse({ ...valid, subjects: valid.subjects.slice(0, 4) }).success).toBe(false);
  });

  it("rejects an empty email", () => {
    expect(outreachCopySchema.safeParse({ ...valid, emails: { ...valid.emails, direct: "Hi" } }).success).toBe(false);
  });
});

describe("modelOutreachCopySchema", () => {
  it("cleans labels, quotes and full stops from subjects", () => {
    const parsed = modelOutreachCopySchema.parse({
      ...valid,
      subjects: ['Subject: "Quick idea."', ...valid.subjects.slice(1)],
    });
    expect(parsed.subjects[0]).toBe("Quick idea");
  });

  it("drops duplicate subjects and keeps five", () => {
    const parsed = modelOutreachCopySchema.parse({
      ...valid,
      subjects: ["Same one", "same one", ...valid.subjects],
    });
    expect(parsed.subjects).toHaveLength(5);
    expect(parsed.subjects[0]).toBe("Same one");
    expect(parsed.subjects[1]).toBe(valid.subjects[0]);
  });

  it("fails when duplicates leave fewer than five subjects", () => {
    const result = modelOutreachCopySchema.safeParse({
      ...valid,
      subjects: ["One", "one", "Two", "Three", "Four"],
    });
    expect(result.success).toBe(false);
  });

  it("clips a long subject at a word boundary", () => {
    const parsed = modelOutreachCopySchema.parse({ ...valid, subjects: [longText(30), ...valid.subjects.slice(1)] });
    expect(parsed.subjects[0].length).toBeLessThanOrEqual(80);
    expect(parsed.subjects[0]).not.toMatch(/\s$/);
  });

  it("keeps only two follow ups", () => {
    const parsed = modelOutreachCopySchema.parse({ ...valid, followUps: [...valid.followUps, longText(20)] });
    expect(parsed.followUps).toHaveLength(2);
  });

  it("rejects a body that runs far too long instead of cutting it", () => {
    const result = modelOutreachCopySchema.safeParse({ ...valid, emails: { ...valid.emails, expert: longText(400) } });
    expect(result.success).toBe(false);
  });
});
