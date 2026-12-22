import { describe, expect, it } from "vitest";
import { brandingFor } from "./branding";

describe("brandingFor", () => {
  it("watermarks the free trial and never white labels it", () => {
    expect(brandingFor(null, true)).toEqual({ watermark: true, whiteLabel: false });
  });

  it("drops the watermark on any paid plan", () => {
    expect(brandingFor("starter", false)).toEqual({ watermark: false, whiteLabel: false });
  });

  it("white labels Pro and Agency only when switched on", () => {
    expect(brandingFor("pro_monthly", true).whiteLabel).toBe(true);
    expect(brandingFor("agency", true).whiteLabel).toBe(true);
    expect(brandingFor("agency", false).whiteLabel).toBe(false);
    expect(brandingFor("starter", true).whiteLabel).toBe(false);
  });
});
