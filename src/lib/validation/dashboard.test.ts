import { describe, expect, it } from "vitest";
import { dashboardLayoutSchema } from "./dashboard";

describe("dashboardLayoutSchema", () => {
  it("accepts known widgets and sizes, including an empty dashboard", () => {
    expect(dashboardLayoutSchema.safeParse([{ id: "leads_found", size: "lg" }]).success).toBe(true);
    expect(dashboardLayoutSchema.safeParse([]).success).toBe(true);
  });

  it("rejects unknown widgets, sizes and oversized lists", () => {
    expect(dashboardLayoutSchema.safeParse([{ id: "weather", size: "sm" }]).success).toBe(false);
    expect(dashboardLayoutSchema.safeParse([{ id: "leads_found", size: "xl" }]).success).toBe(false);
    expect(dashboardLayoutSchema.safeParse(Array(50).fill({ id: "leads_found", size: "sm" })).success).toBe(false);
  });
});
