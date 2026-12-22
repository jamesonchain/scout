import { describe, expect, it } from "vitest";
import { contrastRatio, parseHex } from "@/lib/color";
import { DEFAULT_REPORT_PRIMARY, resolveReportTheme, themeFromBrandKit } from "./theme";

describe("themeFromBrandKit", () => {
  it("uses the color marked primary", () => {
    const theme = themeFromBrandKit({
      colors: [{ hex: "#15803D" }, { hex: "#1d4ed8", role: "primary" }],
      logoUrl: "https://x.com/logo.svg",
    });
    expect(theme).toEqual({ primary: "#1d4ed8", logoUrl: "https://x.com/logo.svg" });
  });

  it("falls back to the most saturated non-neutral color", () => {
    const theme = themeFromBrandKit({ colors: [{ hex: "#ffffff" }, { hex: "#6b7c93" }, { hex: "#e11d48" }], logoUrl: null });
    expect(theme.primary).toBe("#e11d48");
  });

  it("ignores a neutral color even when it is marked primary", () => {
    const theme = themeFromBrandKit({ colors: [{ hex: "#111111", role: "primary" }, { hex: "#b45309" }], logoUrl: null });
    expect(theme.primary).toBe("#b45309");
  });

  it("keeps a distinct accent color", () => {
    const theme = themeFromBrandKit({
      colors: [{ hex: "#1d4ed8", role: "primary" }, { hex: "#f59e0b", role: "accent" }],
      logoUrl: null,
    });
    expect(theme.accent).toBe("#f59e0b");
  });

  it("uses zinc and the icon when the site has no colors or logo", () => {
    expect(themeFromBrandKit({ colors: [{ hex: "#000" }], logoUrl: null, iconUrl: "https://x.com/i.png" })).toEqual({
      primary: DEFAULT_REPORT_PRIMARY,
      logoUrl: "https://x.com/i.png",
    });
    expect(themeFromBrandKit(null)).toEqual({ primary: DEFAULT_REPORT_PRIMARY });
  });

  it("skips invalid hex values", () => {
    expect(themeFromBrandKit({ colors: [{ hex: "red" }], logoUrl: null }).primary).toBe(DEFAULT_REPORT_PRIMARY);
  });
});

describe("resolveReportTheme", () => {
  const white = parseHex("#fff")!;

  it("keeps a dark brand color and puts white text on it", () => {
    const theme = resolveReportTheme({ primary: "#1d4ed8" });
    expect(theme.primary).toBe("#1d4ed8");
    expect(theme.onPrimary).toBe("#ffffff");
  });

  it("darkens a pale brand color so it passes AA on white", () => {
    const theme = resolveReportTheme({ primary: "#fde047" });
    expect(contrastRatio(parseHex(theme.primary)!, white)).toBeGreaterThanOrEqual(4.5);
  });

  it("derives a light tint and border", () => {
    const theme = resolveReportTheme({ primary: "#1d4ed8" });
    expect(contrastRatio(parseHex(theme.tint)!, white)).toBeLessThan(1.15);
    expect(theme.border).not.toBe(theme.tint);
  });

  it("falls back to zinc for a missing or broken theme", () => {
    expect(resolveReportTheme(null).primary).toBe(DEFAULT_REPORT_PRIMARY);
    expect(resolveReportTheme({ primary: "oops" }).primary).toBe(DEFAULT_REPORT_PRIMARY);
    expect(resolveReportTheme(null).logoUrl).toBeNull();
  });
});
