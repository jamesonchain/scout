import { describe, expect, it } from "vitest";
import { telUrl, whatsappUrl } from "./links";
import { toInternational } from "./phone";

describe("toInternational", () => {
  it("adds the country code to numbers written the local way", () => {
    expect(toInternational("07063509207", "NG")).toBe("+2347063509207");
    expect(toInternational("0161 860 5966", "GB")).toBe("+441618605966");
    expect(toInternational("(512) 708-8900", "US")).toBe("+15127088900");
  });

  it("keeps numbers that already have one, whatever the country", () => {
    expect(toInternational("+44 7454 118822", "US")).toBe("+447454118822");
    expect(toInternational("00234 903 987 1925", null)).toBe("+2349039871925");
  });

  it("returns null for numbers it cannot place", () => {
    expect(toInternational("12345", "GB")).toBeNull();
    expect(toInternational("07063509207", null)).toBeNull();
    expect(toInternational("call us", "US")).toBeNull();
  });
});

describe("links", () => {
  it("builds a wa.me link with digits only and the message prefilled", () => {
    expect(whatsappUrl("+2347063509207", "Hi there & hello")).toBe("https://wa.me/2347063509207?text=Hi%20there%20%26%20hello");
  });

  it("builds a tel link", () => {
    expect(telUrl("+441618605966")).toBe("tel:+441618605966");
  });
});
