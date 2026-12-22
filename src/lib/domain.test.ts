import { describe, expect, it } from "vitest";
import { normalizeDomain, normalizeWebsite } from "./domain";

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
