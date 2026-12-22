import { describe, expect, it } from "vitest";
import { dateInputToDate, dateToDateInput, dueState, reminderDue } from "./next-step";

describe("dateInputToDate", () => {
  it("stores the day at noon UTC", () => {
    expect(dateInputToDate("2026-12-25")?.toISOString()).toBe("2026-12-25T12:00:00.000Z");
  });

  it.each(["", "2026-13-01", "2026-02-30", "25/12/2026", "2026-1-5"])("rejects %j", (value) => {
    expect(dateInputToDate(value)).toBeNull();
  });

  it("round trips", () => {
    expect(dateToDateInput(dateInputToDate("2027-03-09") as Date)).toBe("2027-03-09");
  });
});

describe("dueState", () => {
  const now = new Date("2026-12-22T18:00:00Z");
  const day = (value: string) => dateInputToDate(value) as Date;

  it("is overdue before today", () => expect(dueState(day("2026-12-21"), now)).toBe("overdue"));
  it("is today on the day", () => expect(dueState(day("2026-12-22"), now)).toBe("today"));
  it("is soon within three days", () => expect(dueState(day("2026-12-25"), now)).toBe("soon"));
  it("is later after that", () => expect(dueState(day("2026-12-26"), now)).toBe("later"));
});

describe("reminderDue", () => {
  const due = dateInputToDate("2026-12-22") as Date;

  it("is due from the start of the day", () => {
    expect(reminderDue(due, null, new Date("2026-12-22T00:00:00Z"))).toBe(true);
    expect(reminderDue(due, null, new Date("2026-12-21T23:59:59Z"))).toBe(false);
  });

  it("stays due for overdue steps", () => expect(reminderDue(due, null, new Date("2026-12-30T08:00:00Z"))).toBe(true));

  it("is never sent twice", () => {
    expect(reminderDue(due, new Date("2026-12-22T01:00:00Z"), new Date("2026-12-22T09:00:00Z"))).toBe(false);
  });
});
