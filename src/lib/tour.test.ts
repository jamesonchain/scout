import { describe, expect, it } from "vitest";
import { isTourDone, tourDoneCookie } from "./tour";

describe("tour cookie", () => {
  it("reads the done flag among other cookies", () => {
    expect(isTourDone("a=1; scout_tour=done; b=2")).toBe(true);
    expect(isTourDone("scout_tour=done")).toBe(true);
  });

  it("is not done without the flag", () => {
    expect(isTourDone("")).toBe(false);
    expect(isTourDone("scout_tour=no; my_scout_tour=done")).toBe(false);
  });

  it("marks the tour done for a year on every path", () => {
    expect(tourDoneCookie()).toBe("scout_tour=done; path=/; max-age=31536000; samesite=lax");
  });
});
