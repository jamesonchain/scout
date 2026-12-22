import { describe, expect, it } from "vitest";
import { prepareSiteText } from "./site-text";

describe("prepareSiteText", () => {
  it("keeps link labels and drops images and urls", () => {
    const md = "# Riley's Roofing\n![logo](https://x.com/logo.png)\nCall [our team](https://x.com/contact) today https://x.com";
    expect(prepareSiteText(md)).toBe("# Riley's Roofing\nCall our team today");
  });

  it("removes table rules, horizontal rules and html", () => {
    const md = "| a | b |\n|---|---|\n| 1 | 2 |\n\n---\n<div>Gutters</div>";
    expect(prepareSiteText(md)).toBe("| a | b |\n| 1 | 2 |\nGutters");
  });

  it("collapses blank lines, spaces and repeated lines", () => {
    expect(prepareSiteText("Home\n\n\n  Roof   repair \nRoof repair\nMenu")).toBe("Home\nRoof repair\nMenu");
  });

  it("cuts long text at a line break under the limit", () => {
    const md = Array.from({ length: 50 }, (_, i) => `Line number ${i}`).join("\n");
    const out = prepareSiteText(md, 100);
    expect(out.length).toBeLessThanOrEqual(100);
    expect(out.endsWith("\n")).toBe(false);
    expect(out.split("\n").every((line) => line.startsWith("Line number"))).toBe(true);
  });

  it("hard cuts a single very long line", () => {
    expect(prepareSiteText("x".repeat(500), 100)).toHaveLength(100);
  });
});
