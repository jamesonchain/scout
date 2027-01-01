import { describe, expect, it } from "vitest";
import { christmasActive, isChristmasSeason, seasonalSetting, seasonId, seasonScript } from "./season";

describe("isChristmasSeason", () => {
  it("starts at midnight on Dec 20 in Lagos, an hour before UTC", () => {
    expect(isChristmasSeason(new Date("2026-12-19T22:59:59Z"))).toBe(false);
    expect(isChristmasSeason(new Date("2026-12-19T23:00:00Z"))).toBe(true);
  });

  it("runs through Dec 26 and ends at midnight Lagos time", () => {
    expect(isChristmasSeason(new Date("2026-12-26T22:59:59Z"))).toBe(true);
    expect(isChristmasSeason(new Date("2026-12-26T23:00:00Z"))).toBe(false);
  });

  it("is off the rest of the year", () => {
    expect(isChristmasSeason(new Date("2026-07-01T12:00:00Z"))).toBe(false);
    expect(isChristmasSeason(new Date("2026-12-25T12:00:00Z"))).toBe(true);
  });
});

describe("christmasActive", () => {
  const july = new Date("2026-07-01T12:00:00Z");
  const xmas = new Date("2026-12-25T12:00:00Z");
  it("follows the date on auto, and the setting otherwise", () => {
    expect(christmasActive("auto", july)).toBe(false);
    expect(christmasActive("auto", xmas)).toBe(true);
    expect(christmasActive("on", july)).toBe(true);
    expect(christmasActive("off", xmas)).toBe(false);
  });
});

describe("seasonalSetting", () => {
  it("falls back to auto for anything unknown", () => {
    expect(seasonalSetting("on")).toBe("on");
    expect(seasonalSetting("off")).toBe("off");
    expect(seasonalSetting("yes")).toBe("auto");
    expect(seasonalSetting(undefined)).toBe("auto");
  });
});

describe("seasonId", () => {
  it("names the season by the year it starts in", () => {
    expect(seasonId(new Date("2026-12-24T12:00:00Z"))).toBe("2026");
    expect(seasonId(new Date("2027-01-03T12:00:00Z"))).toBe("2026");
  });
});

describe("seasonScript", () => {
  /** Runs the script against a stand in page: no DOM library is needed for a few attributes. */
  function run(setting: "on" | "off", stored: Record<string, string> = {}) {
    const dataset: Record<string, string> = {};
    const icon = { href: "/icon.svg" };
    const document = {
      documentElement: { dataset },
      head: {},
      querySelectorAll: () => [icon],
    };
    const localStorage = { getItem: (key: string) => stored[key] ?? null };
    class MutationObserver {
      observe() {}
    }
    new Function("document", "localStorage", "MutationObserver", seasonScript(setting))(document, localStorage, MutationObserver);
    return { dataset, icon };
  }

  it("marks the page, swaps the favicon, and remembers snow turned off", () => {
    const { dataset, icon } = run("on", { "scout-snow": "off" });
    expect(icon.href).toBe("/seasonal/icon-christmas.svg");
    expect(dataset.season).toBe("christmas");
    expect(dataset.snow).toBe("off");
  });

  it("does nothing when off", () => {
    const { dataset, icon } = run("off");
    expect(dataset.season).toBeUndefined();
    expect(icon.href).toBe("/icon.svg");
  });
});
