import { describe, expect, it } from "vitest";
import { compareVersions, detectJquery } from "./jquery";

describe("detectJquery", () => {
  it("reads the version from the file name", () => {
    expect(detectJquery(["/js/jquery-1.11.3.min.js"], "")).toEqual({ present: true, version: "1.11.3" });
    expect(detectJquery(["/js/jquery-3.6.0.slim.min.js"], "")).toEqual({ present: true, version: "3.6.0" });
  });

  it("reads the version from a CDN path", () => {
    expect(
      detectJquery(["https://ajax.googleapis.com/ajax/libs/jquery/2.1.4/jquery.min.js"], ""),
    ).toEqual({ present: true, version: "2.1.4" });
    expect(detectJquery(["https://cdn.jsdelivr.net/npm/jquery@3.7.1/dist/jquery.min.js"], "")).toEqual({
      present: true,
      version: "3.7.1",
    });
  });

  it("reads the WordPress ver query", () => {
    expect(
      detectJquery(["https://x.com/wp-includes/js/jquery/jquery.min.js?ver=3.7.1"], ""),
    ).toEqual({ present: true, version: "3.7.1" });
  });

  it("falls back to the library banner in inline code", () => {
    expect(detectJquery([], "/*! jQuery v1.12.4 | (c) jQuery Foundation */")).toEqual({
      present: true,
      version: "1.12.4",
    });
  });

  it("ignores jquery-migrate and jQuery plugins", () => {
    expect(detectJquery(["/wp-includes/js/jquery/jquery-migrate.min.js?ver=3.4.1"], "")).toEqual({
      present: false,
      version: null,
    });
    expect(detectJquery(["/js/jquery.fancybox.min.js"], "")).toEqual({ present: false, version: null });
  });

  it("reports jQuery without a version when it cannot tell", () => {
    expect(detectJquery(["/assets/jquery.min.js"], "")).toEqual({ present: true, version: null });
  });

  it("returns absent without jQuery", () => {
    expect(detectJquery(["/app.js"], "console.log(1)")).toEqual({ present: false, version: null });
  });
});

describe("compareVersions", () => {
  it("orders dotted versions", () => {
    expect(compareVersions("1.12.4", "3.0")).toBeLessThan(0);
    expect(compareVersions("3.7.1", "3.7")).toBeGreaterThan(0);
    expect(compareVersions("1.9", "1.9.0")).toBe(0);
    expect(compareVersions("1.10", "1.9")).toBeGreaterThan(0);
  });
});
