import { describe, expect, it } from "vitest";
import { addMonths, yearlyMonthsDue } from "./yearly-grants";

describe("addMonths", () => {
  it("keeps the day of the month", () => {
    expect(addMonths(new Date("2026-03-15T09:00:00Z"), 2).toISOString()).toBe("2026-05-15T09:00:00.000Z");
  });

  it("clamps to the end of shorter months", () => {
    expect(addMonths(new Date("2026-01-31T09:00:00Z"), 1).toISOString()).toBe("2026-02-28T09:00:00.000Z");
    expect(addMonths(new Date("2027-12-31T09:00:00Z"), 2).toISOString()).toBe("2028-02-29T09:00:00.000Z");
  });

  it("crosses years", () => {
    expect(addMonths(new Date("2026-11-10T00:00:00Z"), 3).toISOString()).toBe("2027-02-10T00:00:00.000Z");
  });
});

describe("yearlyMonthsDue", () => {
  const start = new Date("2026-01-10T12:00:00Z");

  it("has nothing due in the first month", () => {
    expect(yearlyMonthsDue(start, new Date("2026-02-10T11:59:59Z"))).toEqual([]);
  });

  it("is due on the monthly anniversary", () => {
    expect(yearlyMonthsDue(start, new Date("2026-02-10T12:00:00Z"))).toEqual([1]);
  });

  it("catches up on missed months", () => {
    expect(yearlyMonthsDue(start, new Date("2026-05-20T00:00:00Z"))).toEqual([1, 2, 3, 4]);
  });

  it("stops at eleven, as the next payment covers month twelve", () => {
    expect(yearlyMonthsDue(start, new Date("2027-06-01T00:00:00Z"))).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  });
});
