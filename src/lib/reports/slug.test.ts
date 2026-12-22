import { describe, expect, it } from "vitest";
import { isReportSlug, reportSlug } from "./slug";

describe("reportSlug", () => {
  it("starts with the business name and ends with a random part", () => {
    const slug = reportSlug("Riley's Roofing & Gutters");
    expect(slug).toMatch(/^rileys-roofing-and-gutters-[0-9A-Za-z]{12}$/);
    expect(isReportSlug(slug)).toBe(true);
  });

  it("is different every time", () => {
    expect(reportSlug("Acme")).not.toBe(reportSlug("Acme"));
  });

  it("falls back for names with no usable characters", () => {
    expect(reportSlug("東京")).toMatch(/^report-[0-9A-Za-z]{12}$/);
  });

  it("rejects malformed slugs", () => {
    for (const bad of ["", "abc", "acme-short", "../etc-passwd123456", "Acme-4f9KxQ2mZ8pL"]) {
      expect(isReportSlug(bad)).toBe(false);
    }
  });
});
