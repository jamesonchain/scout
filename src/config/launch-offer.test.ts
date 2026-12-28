import { describe, expect, it } from "vitest";
import { isLaunchOfferOpen, launchOfferView } from "./launch-offer";

describe("the Hackmas launch offer", () => {
  it("runs until 23:59 on 20 January 2027 in Lagos", () => {
    expect(isLaunchOfferOpen(new Date("2026-12-28T12:00:00Z"))).toBe(true);
    // 23:59:59 in Lagos is 22:59:59 UTC.
    expect(isLaunchOfferOpen(new Date("2027-01-20T23:59:59+01:00"))).toBe(true);
    expect(isLaunchOfferOpen(new Date("2027-01-20T22:59:59Z"))).toBe(true);
    expect(isLaunchOfferOpen(new Date("2027-01-21T00:00:00+01:00"))).toBe(false);
    expect(isLaunchOfferOpen(new Date("2027-01-20T23:30:00Z"))).toBe(false);
  });

  it("shows $19 with its deadline before, and nothing after", () => {
    expect(launchOfferView(new Date("2027-01-10T09:00:00Z"))).toEqual({
      planId: "starter",
      priceCents: 1900,
      endsAt: "2027-01-21T00:00:00+01:00",
      label: "Launch price until 20 Jan 2027",
    });
    expect(launchOfferView(new Date("2027-01-21T08:00:00Z"))).toBeNull();
  });
});
