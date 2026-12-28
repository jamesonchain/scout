import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Place } from "@/lib/places/rank";

const places = vi.hoisted(() => ({ getPlace: vi.fn(), matchTypedPlace: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("@sentry/nextjs", () => ({ captureException: vi.fn() }));
vi.mock("@/server/places/search", () => places);

const { resolveSearchPlace } = await import("./place");

const manchester: Place = {
  id: 2643123,
  name: "Manchester",
  region: "England",
  country: "United Kingdom",
  countryCode: "GB",
  latitude: 53.48095,
  longitude: -2.23743,
  population: 395515,
};

describe("resolveSearchPlace", () => {
  beforeEach(() => {
    places.getPlace.mockReset().mockResolvedValue(null);
    places.matchTypedPlace.mockReset().mockResolvedValue(null);
  });

  it("uses a picked city as is", async () => {
    places.getPlace.mockResolvedValue(manchester);
    const resolved = await resolveSearchPlace("Manchester, England, United Kingdom", 2643123);
    expect(resolved).toEqual({ location: "Manchester, England, United Kingdom", place: manchester, locationInput: null });
    expect(places.matchTypedPlace).not.toHaveBeenCalled();
  });

  it("matches typed text to a city and remembers what was typed", async () => {
    places.matchTypedPlace.mockResolvedValue(manchester);
    const resolved = await resolveSearchPlace("manchester uk");
    expect(resolved).toEqual({ location: "Manchester, England, United Kingdom", place: manchester, locationInput: "manchester uk" });
  });

  it("leaves regions and countries to the geocoder", async () => {
    expect(await resolveSearchPlace("Texas")).toEqual({ location: "Texas", place: null, locationInput: null });
  });

  it("falls back to the typed text when the city list can't be read", async () => {
    places.matchTypedPlace.mockRejectedValue(new Error("relation cities does not exist"));
    expect(await resolveSearchPlace("Lagos")).toEqual({ location: "Lagos", place: null, locationInput: null });
  });
});
