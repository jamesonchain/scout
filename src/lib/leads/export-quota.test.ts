import { describe, expect, it } from "vitest";
import { exportAllowanceText, exportRowsLeft, startOfUtcDay } from "./export-quota";

describe("export quota", () => {
  it("resets at midnight UTC", () => {
    expect(startOfUtcDay(new Date("2026-12-24T23:59:59Z")).toISOString()).toBe("2026-12-24T00:00:00.000Z");
    expect(startOfUtcDay(new Date("2026-12-25T00:00:01Z")).toISOString()).toBe("2026-12-25T00:00:00.000Z");
  });

  it("allows 200 rows a day and never goes below zero", () => {
    expect(exportRowsLeft(0)).toBe(200);
    expect(exportRowsLeft(150)).toBe(50);
    expect(exportRowsLeft(260)).toBe(0);
  });

  it("explains what is left", () => {
    expect(exportAllowanceText({ pipelineLeads: 1, rowsLeft: 200 })).toBe("1 pipeline lead. 200 of 200 rows left today.");
    expect(exportAllowanceText({ pipelineLeads: 12, rowsLeft: 0 })).toBe(
      "12 pipeline leads. You've used today's 200 rows; more at midnight UTC.",
    );
  });
});
