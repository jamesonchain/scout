import { describe, expect, it } from "vitest";
import { scoreDesign } from "./design";
import { healthyInput, healthySignals } from "./test-helpers";

const withHtml = (overrides: Parameters<typeof healthySignals>[0]) =>
  scoreDesign(healthyInput({ html: healthySignals(overrides) }));

describe("scoreDesign", () => {
  it("scores a modern site 100", () => {
    expect(scoreDesign(healthyInput())).toEqual({ score: 100, issues: [] });
  });

  it("has no score without HTML", () => {
    expect(scoreDesign(healthyInput({ html: null })).score).toBeNull();
  });

  it("flags Flash as critical", () => {
    expect(withHtml({ usesFlash: true }).issues).toMatchObject([{ code: "uses_flash", severity: "critical" }]);
  });

  it("flags table layouts", () => {
    expect(withHtml({ layoutTables: 2 }).issues).toMatchObject([{ code: "table_layout", severity: "high", evidence: { layoutTables: 2 } }]);
  });

  it("grades the copyright year by age", () => {
    const at = (copyrightYear: number | null) => withHtml({ copyrightYear }).issues[0];
    expect(at(2026)).toBeUndefined();
    expect(at(2025)).toBeUndefined();
    expect(at(2024)).toMatchObject({ code: "stale_copyright", severity: "medium", title: "Footer says © 2024" });
    expect(at(2021)).toMatchObject({ severity: "high" });
    expect(at(null)).toBeUndefined();
  });

  it("grades jQuery by version", () => {
    const at = (version: string | null) => withHtml({ jquery: { present: true, version } }).issues[0];
    expect(at("3.7.1")).toBeUndefined();
    expect(at("1.12.4")).toMatchObject({ code: "outdated_jquery", severity: "medium" });
    expect(at("1.4.2")).toMatchObject({ severity: "high" });
    expect(at(null)).toBeUndefined();
  });

  it("flags deprecated markup, IE code and an old doctype", () => {
    const result = withHtml({ legacyMarkup: ["<font>", "bgcolor"], ieConditionalComments: true, hasDoctypeHtml5: false });
    expect(result.issues.map((i) => i.code)).toEqual(["legacy_markup", "internet_explorer_code", "old_doctype"]);
    expect(result.issues[0].description).toContain("<font>, bgcolor");
  });

  it("counts a missing viewport against design without a duplicate issue", () => {
    const result = withHtml({ viewport: { present: false, content: null, blocksZoom: false } });
    expect(result).toEqual({ score: 75, issues: [] });
  });

  it("bottoms out at 0 for a very old site", () => {
    const result = withHtml({
      usesFlash: true,
      layoutTables: 3,
      copyrightYear: 2009,
      jquery: { present: true, version: "1.3.2" },
      viewport: { present: false, content: null, blocksZoom: false },
    });
    expect(result.score).toBe(0);
  });
});
