import { describe, expect, it } from "vitest";
import { axisWidth, buildActivitySeries, isActivityEmpty, peakDay, sumSeries, utcDay } from "@/lib/activity";

const end = new Date("2026-12-22T18:30:00Z");

describe("buildActivitySeries", () => {
  it("returns one point per day, oldest first, ending today", () => {
    const points = buildActivitySeries([], end, 30);
    expect(points).toHaveLength(30);
    expect(points[0]?.day).toBe("2026-11-23");
    expect(points.at(-1)?.day).toBe("2026-12-22");
  });

  it("fills counts into the right day and series", () => {
    const points = buildActivitySeries(
      [
        { day: "2026-12-22", series: "leads", count: 12 },
        { day: "2026-12-20", series: "scans", count: 3 },
        { day: "2026-12-20", series: "scans", count: 2 },
      ],
      end,
      7,
    );
    expect(points.at(-1)).toMatchObject({ day: "2026-12-22", leads: 12, scans: 0 });
    expect(points.find((p) => p.day === "2026-12-20")?.scans).toBe(5);
  });

  it("drops counts outside the window", () => {
    const points = buildActivitySeries([{ day: "2026-01-01", series: "searches", count: 9 }], end, 30);
    expect(sumSeries(points, "searches")).toBe(0);
  });

  it("crosses month boundaries without gaps", () => {
    const days = buildActivitySeries([], new Date("2026-03-02T00:00:00Z"), 4).map((p) => p.day);
    expect(days).toEqual(["2026-02-27", "2026-02-28", "2026-03-01", "2026-03-02"]);
  });
});

describe("isActivityEmpty", () => {
  it("is true with no activity", () => {
    expect(isActivityEmpty(buildActivitySeries([], end, 5))).toBe(true);
  });

  it("is false with any activity", () => {
    const points = buildActivitySeries([{ day: "2026-12-22", series: "reportViews", count: 1 }], end, 5);
    expect(isActivityEmpty(points)).toBe(false);
  });
});

describe("utcDay", () => {
  it("formats in UTC", () => expect(utcDay(new Date("2026-12-22T23:59:59Z"))).toBe("2026-12-22"));
});

describe("peakDay", () => {
  it("adds up every series on the busiest day", () => {
    expect(
      peakDay([
        { day: "2026-12-01", searches: 1, leads: 90, scans: 5, reportViews: 0 },
        { day: "2026-12-02", searches: 4, leads: 396, scans: 19, reportViews: 1 },
      ]),
    ).toBe(420);
    expect(peakDay([])).toBe(0);
  });
});

describe("axisWidth", () => {
  it("grows with the number of digits", () => {
    expect(axisWidth(5)).toBeLessThan(axisWidth(420));
    expect(axisWidth(420)).toBeLessThan(axisWidth(996));
    expect(axisWidth(0)).toBe(axisWidth(1));
  });
});
