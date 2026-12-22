import { describe, expect, it } from "vitest";
import {
  contrastRatio,
  ensureContrastOnWhite,
  isNeutral,
  luminance,
  normalizeHex,
  parseHex,
  readableTextOn,
  saturation,
  toHex,
} from "./color";

const rgb = (hex: string) => parseHex(hex)!;

describe("parseHex and normalizeHex", () => {
  it("parses six and three digit colors with or without #", () => {
    expect(parseHex("#F97316")).toEqual({ r: 249, g: 115, b: 22 });
    expect(parseHex("fff")).toEqual({ r: 255, g: 255, b: 255 });
  });

  it("rejects anything else", () => {
    for (const bad of ["", "#12", "#gggggg", "rgb(0,0,0)", "#12345678"]) expect(parseHex(bad)).toBeNull();
  });

  it("normalizes to lowercase #rrggbb", () => {
    expect(normalizeHex(" #ABC ")).toBe("#aabbcc");
    expect(normalizeHex("nope")).toBeNull();
    expect(toHex({ r: 0, g: 128.4, b: 255 })).toBe("#0080ff");
  });
});

describe("luminance and contrast", () => {
  it("matches the WCAG reference values", () => {
    expect(luminance(rgb("#000"))).toBe(0);
    expect(luminance(rgb("#fff"))).toBe(1);
    expect(contrastRatio(rgb("#000"), rgb("#fff"))).toBeCloseTo(21, 5);
    expect(contrastRatio(rgb("#777"), rgb("#fff"))).toBeCloseTo(4.48, 2);
  });

  it("is symmetric", () => {
    expect(contrastRatio(rgb("#f97316"), rgb("#18181b"))).toBe(contrastRatio(rgb("#18181b"), rgb("#f97316")));
  });
});

describe("isNeutral", () => {
  it("flags greys, white and black", () => {
    for (const hex of ["#ffffff", "#000000", "#808080", "#f4f4f5", "#18181b"]) expect(isNeutral(rgb(hex))).toBe(true);
  });

  it("keeps real brand colors", () => {
    for (const hex of ["#f97316", "#1d4ed8", "#b45309", "#15803d"]) expect(isNeutral(rgb(hex))).toBe(false);
    expect(saturation(rgb("#f97316"))).toBeGreaterThan(0.8);
  });
});

describe("readableTextOn", () => {
  it("picks white on dark and near-black on light", () => {
    expect(readableTextOn(rgb("#1d4ed8"))).toBe("#ffffff");
    expect(readableTextOn(rgb("#fde047"))).toBe("#09090b");
  });
});

describe("ensureContrastOnWhite", () => {
  it("darkens pale colors until text on white passes AA", () => {
    const fixed = ensureContrastOnWhite(rgb("#fde047"));
    expect(contrastRatio(fixed, rgb("#fff"))).toBeGreaterThanOrEqual(4.5);
  });

  it("leaves colors that already pass alone", () => {
    expect(ensureContrastOnWhite(rgb("#1d4ed8"))).toEqual(rgb("#1d4ed8"));
  });
});
