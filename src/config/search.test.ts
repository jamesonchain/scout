import { describe, expect, it } from "vitest";
import { RADIUS_OPTIONS_KM, WHOLE_AREA_KM, radiusLabel } from "./search";

describe("radius options", () => {
  it("offers the whole area first", () => {
    expect(RADIUS_OPTIONS_KM[0]).toBe(WHOLE_AREA_KM);
  });

  it("labels the whole area and plain radii", () => {
    expect(radiusLabel(0)).toBe("Whole area");
    expect(radiusLabel(25)).toBe("25 km");
  });
});
