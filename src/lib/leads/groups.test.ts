import { describe, expect, it } from "vitest";
import { dayCountLabel, dayKey, dayLabel, groupLeadsBySearch, timeOfDay } from "./groups";
import type { LeadRow, LeadSearch } from "./types";

const LAGOS = { now: new Date("2026-12-28T15:00:00Z"), timeZone: "Africa/Lagos" };

const search = (searchId: string, searchedAt: string, niche = "Dentists", location = "Austin, TX"): LeadSearch => ({
  searchId,
  niche,
  location,
  searchedAt,
});

const lead = (id: string, foundBy: LeadSearch[], createdAt = "2026-12-01T09:00:00.000Z") =>
  ({ id, name: id, foundBy, createdAt, searchId: foundBy.at(-1)?.searchId ?? null }) as LeadRow;

const today = search("srch_today", "2026-12-28T13:05:00.000Z", "Plumbers", "Manchester");
const todayLater = search("srch_today2", "2026-12-28T14:40:00.000Z", "Salons", "Lagos");
const yesterday = search("srch_yday", "2026-12-27T08:00:00.000Z");
const older = search("srch_old", "2026-12-23T10:15:00.000Z", "Bakeries", "Portland, OR");

const shape = (rows: LeadRow[], options = LAGOS) =>
  groupLeadsBySearch(rows, (row) => row, options).map((day) => ({
    day: day.label,
    count: day.count,
    searches: day.searches.map((s) => [s.key, s.time, s.items.map((i) => i.id), s.alsoFoundEarlier]),
  }));

describe("dayLabel", () => {
  it("says Today, Yesterday, then the full date", () => {
    expect(dayLabel("2026-12-28", LAGOS)).toBe("Today");
    expect(dayLabel("2026-12-27", LAGOS)).toBe("Yesterday");
    expect(dayLabel("2026-12-23", LAGOS)).toBe("Wednesday, 23 December 2026");
    expect(dayLabel("2026-12-22", LAGOS)).toBe("Tuesday, 22 December 2026");
  });

  it("uses the visitor's calendar, not UTC's", () => {
    // 23:30 UTC on the 27th is already the 28th in Lagos (UTC+1), and still the 27th in Austin.
    expect(dayKey("2026-12-27T23:30:00Z", "Africa/Lagos")).toBe("2026-12-28");
    expect(dayKey("2026-12-27T23:30:00Z", "America/Chicago")).toBe("2026-12-27");
    expect(timeOfDay("2026-12-27T23:30:00Z", "Africa/Lagos")).toBe("00:30");
    expect(dayLabel("2026-12-27", { now: new Date("2026-12-28T00:10:00+01:00"), timeZone: "Africa/Lagos" })).toBe(
      "Yesterday",
    );
  });
});

describe("groupLeadsBySearch", () => {
  it("puts each search in its own section under its day, newest first, with its time and leads", () => {
    const rows = [
      lead("a", [today]),
      lead("b", [older]),
      lead("c", [todayLater]),
      lead("d", [yesterday]),
      lead("e", [today]),
    ];
    expect(shape(rows)).toEqual([
      {
        day: "Today",
        count: 3,
        searches: [
          ["srch_today2", "15:40", ["c"], 0],
          ["srch_today", "14:05", ["a", "e"], 0],
        ],
      },
      { day: "Yesterday", count: 1, searches: [["srch_yday", "09:00", ["d"], 0]] },
      { day: "Wednesday, 23 December 2026", count: 1, searches: [["srch_old", "11:15", ["b"], 0]] },
    ]);
  });

  it("lists a lead found by several searches once, under the latest, and counts it as found earlier", () => {
    const rows = [lead("a", [today, older]), lead("b", [older]), lead("c", [today])];
    const days = shape(rows);
    expect(days.flatMap((d) => d.searches.flatMap((s) => s[2]))).toEqual(["a", "c", "b"]);
    expect(days[0]!.searches[0]).toEqual(["srch_today", "14:05", ["a", "c"], 1]);
  });

  it("keeps the order leads came in, so the table's sort applies inside each search", () => {
    const rows = [lead("z", [today]), lead("m", [today]), lead("a", [today])];
    expect(shape(rows)[0]!.searches[0]![2]).toEqual(["z", "m", "a"]);
  });

  it("groups leads no search links to by the day they were added", () => {
    const rows = [lead("a", [], "2026-12-28T09:00:00.000Z"), lead("b", [], "2026-12-28T11:00:00.000Z"), lead("c", [today])];
    const days = groupLeadsBySearch(rows, (row) => row, LAGOS);
    expect(days).toHaveLength(1);
    const none = days[0]!.searches.find((s) => s.searchId === null)!;
    expect(none.key).toBe("none:2026-12-28");
    expect(none.items.map((i) => i.id)).toEqual(["a", "b"]);
    expect(none.niche).toBeNull();
  });

  it("works on any item type, such as table rows", () => {
    const rows = [{ original: lead("a", [today]) }];
    expect(groupLeadsBySearch(rows, (row) => row.original, LAGOS)[0]!.searches[0]!.items).toEqual(rows);
  });
});

describe("dayCountLabel", () => {
  it("counts the searches and leads of a day, singular and plural", () => {
    const days = groupLeadsBySearch(
      [lead("a", [today]), lead("b", [todayLater]), lead("c", [todayLater]), lead("d", [yesterday])],
      (row) => row,
      LAGOS,
    );
    expect(days.map(dayCountLabel)).toEqual(["2 searches · 3 leads", "1 search · 1 lead"]);
  });

  it("counts leads added without a search as one group", () => {
    const days = groupLeadsBySearch([lead("x", [], "2026-12-28T09:00:00.000Z"), lead("y", [], "2026-12-28T10:00:00.000Z")], (row) => row, LAGOS);
    expect(dayCountLabel(days[0])).toBe("1 search · 2 leads");
  });
});
