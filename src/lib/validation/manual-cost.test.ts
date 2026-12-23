import { describe, expect, it } from "vitest";
import { manualCostSchema } from "./manual-cost";

const schema = manualCostSchema("2026-12-24");
const valid = { incurredOn: "2026-12-21", category: "ads", description: "Launch ads", amount: "$1,250.50" };

describe("manualCostSchema", () => {
  it("parses a cost into cents", () => {
    expect(schema.parse(valid)).toEqual({ ...valid, amount: 125050 });
  });

  it("refuses days in the future and impossible dates", () => {
    expect(schema.safeParse({ ...valid, incurredOn: "2026-12-25" }).success).toBe(false);
    expect(schema.safeParse({ ...valid, incurredOn: "2026-02-30" }).success).toBe(false);
    expect(schema.safeParse({ ...valid, incurredOn: "yesterday" }).success).toBe(false);
  });

  it("refuses unknown categories", () => {
    expect(schema.safeParse({ ...valid, category: "lunch" }).success).toBe(false);
  });

  it("needs a description", () => {
    expect(schema.safeParse({ ...valid, description: " " }).success).toBe(false);
  });

  it("refuses zero, negative, malformed and huge amounts", () => {
    for (const amount of ["0", "-5", "12.345", "abc", "100000.01"]) {
      expect(schema.safeParse({ ...valid, amount }).success, amount).toBe(false);
    }
    expect(schema.parse({ ...valid, amount: "100000" }).amount).toBe(10_000_000);
  });
});
