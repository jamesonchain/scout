import { describe, expect, it } from "vitest";
import { layoutColumns } from "./column-widths";

const DEFAULT = ["select", "name", "opportunityScore", "category", "city", "rating", "phone"];
const sum = (widths: Record<string, number>) => Object.values(widths).reduce((a, b) => a + b, 0);

describe("layoutColumns", () => {
  it("fits the default columns at 1280px with the sidebar open", () => {
    const layout = layoutColumns(DEFAULT, 960);
    expect(layout.fits).toBe(true);
    expect(sum(layout.widths)).toBe(960);
  });

  it("gives Business the most of the spare width", () => {
    const { widths } = layoutColumns(DEFAULT, 1120);
    expect(widths.name).toBeGreaterThan(widths.category!);
    expect(widths.category).toBeGreaterThan(widths.city!);
    expect(widths.phone).toBe(160);
    expect(sum(widths)).toBe(1120);
  });

  it("keeps the minimums and scrolls when they don't fit", () => {
    const layout = layoutColumns(DEFAULT, 700);
    expect(layout.fits).toBe(false);
    expect(layout.total).toBe(sum(layout.widths));
    expect(layout.total).toBeGreaterThan(700);
  });

  it("scrolls before measuring, so the first paint never clips", () => {
    expect(layoutColumns(DEFAULT, null).fits).toBe(false);
  });

  it("makes room for extra columns, or scrolls once they no longer fit", () => {
    expect(layoutColumns([...DEFAULT, "email", "search", "createdAt"], 960).fits).toBe(false);
    expect(layoutColumns([...DEFAULT, "email"], 1400).fits).toBe(true);
  });
});
