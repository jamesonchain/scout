import { describe, expect, it } from "vitest";
import { normalizeRoastUrl, roastVerdict } from "./roast";

describe("normalizeRoastUrl", () => {
  it("adds https and keeps only the homepage", () => {
    expect(normalizeRoastUrl("example.com")).toBe("https://example.com/");
    expect(normalizeRoastUrl("  www.Example.co.uk/about?x=1 ")).toBe("https://www.example.co.uk/");
    expect(normalizeRoastUrl("http://shop.example.com/menu")).toBe("http://shop.example.com/");
  });

  it("refuses anything that isn't a public web address", () => {
    for (const input of [
      "",
      "not a site",
      "localhost",
      "http://localhost:3000",
      "192.168.0.1",
      "http://10.0.0.1/admin",
      "ftp://example.com",
      "https://user:pass@example.com",
      "https://example.com:8443",
      "printer.local",
      "javascript:alert(1)",
      `${"a".repeat(200)}.com`,
    ]) {
      expect(normalizeRoastUrl(input), input).toBeNull();
    }
  });
});

describe("roastVerdict", () => {
  it("matches the health tone", () => {
    expect(roastVerdict(20)).toMatch(/^Ouch/);
    expect(roastVerdict(60)).toMatch(/^Not bad/);
    expect(roastVerdict(90)).toMatch(/^Solid/);
  });
});
