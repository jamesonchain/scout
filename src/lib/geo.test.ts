import { describe, expect, it } from "vitest";
import { bboxAround, bboxContains, bboxSizeKm, distanceKm, isWithinRadius, zoomForRadiusKm } from "./geo";

const austin = { lat: 30.2672, lng: -97.7431 };
const roundRock = { lat: 30.5083, lng: -97.6789 };

describe("distanceKm", () => {
  it("is zero for the same point", () => {
    expect(distanceKm(austin, austin)).toBe(0);
  });

  it("matches the known Austin to Round Rock distance", () => {
    expect(distanceKm(austin, roundRock)).toBeCloseTo(27.5, 0);
  });
});

describe("isWithinRadius", () => {
  it("includes points inside the radius", () => {
    expect(isWithinRadius(austin, roundRock, 30)).toBe(true);
  });

  it("excludes points outside the radius plus tolerance", () => {
    expect(isWithinRadius(austin, roundRock, 10)).toBe(false);
  });

  it("allows a 10% tolerance by default", () => {
    expect(isWithinRadius(austin, roundRock, 25.5)).toBe(true);
  });
});

describe("zoomForRadiusKm", () => {
  it.each([
    [5, 13],
    [10, 12],
    [25, 11],
    [50, 10],
  ])("maps %i km to zoom %i", (radius, zoom) => {
    expect(zoomForRadiusKm(radius)).toBe(zoom);
  });

  it("clamps extreme radii", () => {
    expect(zoomForRadiusKm(0)).toBe(15);
    expect(zoomForRadiusKm(5000)).toBe(8);
  });
});

describe("bounding boxes", () => {
  const austin = { lat: 30.2672, lng: -97.7431 };

  it("builds a box that just contains the circle", () => {
    const box = bboxAround(austin, 10);
    const { widthKm, heightKm } = bboxSizeKm(box);
    expect(widthKm).toBeCloseTo(20, 0);
    expect(heightKm).toBeCloseTo(20, 0);
    expect(bboxContains(box, austin)).toBe(true);
    expect(bboxContains(box, { lat: austin.lat + 0.2, lng: austin.lng })).toBe(false);
  });

  it("stays on the globe near the poles and the date line", () => {
    const box = bboxAround({ lat: 89.9, lng: 179.9 }, 50);
    expect(box.north).toBeLessThanOrEqual(90);
    expect(box.east).toBeLessThanOrEqual(180);
  });
});
