import { describe, expect, it } from "vitest";
import {
  STALLED_AFTER_MS,
  type SearchSnapshot,
  currentSearchStep,
  isStalled,
  isTerminal,
  sameSnapshot,
  splitFoundCount,
  withFoundCount,
} from "./search-progress";

const snapshot: SearchSnapshot = { status: "running", progress: 20, message: "Reading", resultCount: 0, error: null };

describe("isTerminal", () => {
  it("is true only for finished searches", () => {
    expect(isTerminal("completed")).toBe(true);
    expect(isTerminal("failed")).toBe(true);
    expect(isTerminal("queued")).toBe(false);
    expect(isTerminal("running")).toBe(false);
  });
});

describe("isStalled", () => {
  const now = Date.parse("2026-12-22T12:00:00Z");
  const old = new Date(now - STALLED_AFTER_MS - 1);

  it("flags unfinished searches older than the limit", () => {
    expect(isStalled({ status: "queued", createdAt: old }, now)).toBe(true);
    expect(isStalled({ status: "running", createdAt: old.toISOString() }, now)).toBe(true);
  });

  it("never flags finished or recent searches", () => {
    expect(isStalled({ status: "completed", createdAt: old }, now)).toBe(false);
    expect(isStalled({ status: "running", createdAt: new Date(now - 1000) }, now)).toBe(false);
  });
});

describe("sameSnapshot", () => {
  it("compares every rendered field", () => {
    expect(sameSnapshot(snapshot, { ...snapshot })).toBe(true);
    expect(sameSnapshot(snapshot, { ...snapshot, progress: 21 })).toBe(false);
    expect(sameSnapshot(null, snapshot)).toBe(false);
  });
});

describe("found so far", () => {
  it("adds the count to a message and reads it back", () => {
    const message = withFoundCount("Searching for dentists (area 1–4 of 12)", 23);
    expect(message).toBe("Searching for dentists (area 1–4 of 12) · 23 found so far");
    expect(splitFoundCount(message)).toEqual({ text: "Searching for dentists (area 1–4 of 12)", found: 23 });
  });

  it("leaves the message alone before anything is found", () => {
    expect(withFoundCount("Finding Lagos", 0)).toBe("Finding Lagos");
    expect(splitFoundCount("Finding Lagos")).toEqual({ text: "Finding Lagos", found: null });
    expect(splitFoundCount(null)).toEqual({ text: null, found: null });
  });
});

describe("currentSearchStep", () => {
  it("follows the pipeline's progress values", () => {
    expect([0, 5, 15, 85, 88, 90, 99].map(currentSearchStep)).toEqual([0, 0, 1, 1, 2, 3, 3]);
  });
});
