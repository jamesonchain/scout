import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { issueCategoryEnum, issueSeverityEnum } from "@/db/schema";
import { DEMO_SAMPLE, SAMPLES, getSample } from "./index";

describe("sample reports", () => {
  it("has unique slugs", () => {
    expect(new Set(SAMPLES.map((s) => s.slug)).size).toBe(SAMPLES.length);
  });

  it.each(SAMPLES.map((s) => [s.slug, s] as const))("%s points at images that exist", (_slug, sample) => {
    for (const path of Object.values(sample.images)) {
      if (path) expect(existsSync(join(process.cwd(), "public", path))).toBe(true);
    }
    expect(sample.images.desktop).toMatch(new RegExp(`^/samples/${sample.slug}/`));
  });

  it.each(SAMPLES.map((s) => [s.slug, s] as const))("%s has valid scores and issues", (_slug, sample) => {
    expect(sample.opportunityScore).toBeGreaterThanOrEqual(0);
    expect(sample.opportunityScore).toBeLessThanOrEqual(100);
    expect(sample.issues.length).toBe(sample.issueCount);
    for (const issue of sample.issues) {
      expect(issueSeverityEnum.enumValues).toContain(issue.severity);
      expect(issueCategoryEnum.enumValues).toContain(issue.category);
    }
    expect(new URL(sample.business.website).protocol).toMatch(/^https?:$/);
    expect(Number.isNaN(Date.parse(sample.auditedAt))).toBe(false);
  });

  it("sorts by opportunity score and finds by slug", () => {
    const scores = SAMPLES.map((s) => s.opportunityScore);
    expect(scores).toEqual([...scores].sort((a, b) => b - a));
    expect(getSample(DEMO_SAMPLE.slug)).toBe(DEMO_SAMPLE);
    expect(getSample("missing")).toBeUndefined();
  });
});
