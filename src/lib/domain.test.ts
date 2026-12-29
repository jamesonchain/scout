import { describe, expect, it } from "vitest";
import { normalizeDomain, normalizeWebsite, scanTarget } from "./domain";

describe("normalizeDomain", () => {
  it.each([
    ["https://www.Smith-Plumbing.com/contact", "smith-plumbing.com"],
    ["smithplumbing.com", "smithplumbing.com"],
    ["http://shop.smithplumbing.com", "smithplumbing.com"],
    ["https://www.smith-plumbing.co.uk/", "smith-plumbing.co.uk"],
    ["  WWW.ACME.COM.AU  ", "acme.com.au"],
  ])("normalizes %s", (input, expected) => {
    expect(normalizeDomain(input)).toBe(expected);
  });

  it.each([null, undefined, "", "   ", "mailto:hi@acme.com", "tel:+15551234", "http://192.168.0.1", "localhost", "not a url"])(
    "rejects %s",
    (input) => {
      expect(normalizeDomain(input)).toBeNull();
    },
  );
});

describe("normalizeWebsite", () => {
  it("adds https and drops a bare trailing slash", () => {
    expect(normalizeWebsite("acme.com/")).toBe("https://acme.com");
  });

  it("keeps the path but drops tracking params and fragments", () => {
    expect(normalizeWebsite("http://Acme.com/plumbing?utm_source=gmb&id=4#top")).toBe(
      "http://acme.com/plumbing?id=4",
    );
  });

  it("rejects invalid websites", () => {
    expect(normalizeWebsite("tel:555")).toBeNull();
  });
});

describe("scanTarget", () => {
  it("scans a stored domain at the website's canonical URL", () => {
    expect(scanTarget({ domain: "smith.co.uk", website: "https://www.smith.co.uk/?utm_source=maps" })).toEqual({
      domain: "smith.co.uk",
      url: "https://www.smith.co.uk",
    });
  });

  it("works the domain out from the website when none was stored", () => {
    expect(scanTarget({ domain: null, website: "rose-bakery.com" })).toEqual({ domain: "rose-bakery.com", url: "https://rose-bakery.com" });
  });

  it("has nothing to scan without a public website", () => {
    expect(scanTarget({ domain: null, website: null })).toBeNull();
    expect(scanTarget({ domain: null, website: "http://192.168.1.10" })).toBeNull();
    expect(scanTarget({ domain: null, website: "https://bakery.example" })).toBeNull();
  });
});
