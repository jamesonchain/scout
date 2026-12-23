import { describe, expect, it, vi } from "vitest";
import { type GeocodeDeps, geocodeCacheKey, geocodeWithPolicy } from "./geocode";
import type { GeocodedLocation } from "./types";

const austin: GeocodedLocation = {
  lat: 30.26,
  lng: -97.74,
  label: "Austin, Texas, United States",
  city: "Austin",
  region: "Texas",
  country: "United States",
  countryCode: "US",
  bbox: null,
  kind: "place",
};

function deps(overrides: Partial<GeocodeDeps> = {}): GeocodeDeps {
  return {
    lookup: vi.fn().mockResolvedValue(austin),
    read: vi.fn().mockResolvedValue(undefined),
    write: vi.fn().mockResolvedValue(undefined),
    claimSlot: vi.fn().mockResolvedValue({ allowed: true, retryAfterSeconds: 0 }),
    sleep: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };
}

describe("geocodeCacheKey", () => {
  it("ignores case and extra spaces", () => {
    expect(geocodeCacheKey("  Austin,  TX ")).toBe(geocodeCacheKey("austin, tx"));
  });
});

describe("geocodeWithPolicy", () => {
  it("answers from the cache without calling the geocoder", async () => {
    const d = deps({ read: vi.fn().mockResolvedValue({ place: austin }) });
    expect(await geocodeWithPolicy("Austin, TX", d)).toEqual(austin);
    expect(d.lookup).not.toHaveBeenCalled();
    expect(d.claimSlot).not.toHaveBeenCalled();
  });

  it("caches places it could not find", async () => {
    const d = deps({ read: vi.fn().mockResolvedValue({ place: null }) });
    expect(await geocodeWithPolicy("Nowhereville", d)).toBeNull();
    expect(d.lookup).not.toHaveBeenCalled();
  });

  it("looks up and stores a new place", async () => {
    const d = deps();
    expect(await geocodeWithPolicy("Austin, TX", d)).toEqual(austin);
    expect(d.write).toHaveBeenCalledWith("nominatim:austin, tx", { place: austin });
  });

  it("waits for the one-per-second slot", async () => {
    const claimSlot = vi
      .fn()
      .mockResolvedValueOnce({ allowed: false, retryAfterSeconds: 1 })
      .mockResolvedValueOnce({ allowed: true, retryAfterSeconds: 0 });
    const d = deps({ claimSlot });
    await geocodeWithPolicy("Lagos", d);
    expect(d.sleep).toHaveBeenCalledWith(1000);
    expect(d.lookup).toHaveBeenCalledTimes(1);
  });

  it("gives up when the slot never frees", async () => {
    const d = deps({ claimSlot: vi.fn().mockResolvedValue({ allowed: false, retryAfterSeconds: 1 }) });
    await expect(geocodeWithPolicy("Lagos", d)).rejects.toThrow("busy");
    expect(d.lookup).not.toHaveBeenCalled();
  });
});
