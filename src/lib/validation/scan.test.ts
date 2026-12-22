import { describe, expect, it } from "vitest";
import { scanRequestSchema } from "./scan";

describe("scanRequestSchema", () => {
  it("accepts lead ids", () => {
    expect(scanRequestSchema.safeParse(["lead_abc123", "lead_XYZ9"]).success).toBe(true);
  });

  it("rejects an empty or oversized selection", () => {
    expect(scanRequestSchema.safeParse([]).error?.issues[0].message).toBe("Choose at least one lead to scan.");
    expect(scanRequestSchema.safeParse(Array.from({ length: 51 }, (_, i) => `lead_${i}`)).success).toBe(false);
  });

  it("rejects anything that is not a lead id", () => {
    expect(scanRequestSchema.safeParse(["scan_abc"]).success).toBe(false);
    expect(scanRequestSchema.safeParse(["lead_' or 1=1"]).success).toBe(false);
  });
});
