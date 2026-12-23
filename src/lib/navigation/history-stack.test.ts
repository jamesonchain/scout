import { describe, expect, it } from "vitest";
import { emptyStack, parseStack, previousEntry, recordNavigation, samePath } from "./history-stack";

describe("recordNavigation", () => {
  it("starts a trail on the first load", () => {
    expect(recordNavigation(null, "/leads", "load")).toEqual({ entries: ["/leads"], index: 0 });
  });

  it("keeps its place on a reload and starts over on a new entry point", () => {
    const stack = { entries: ["/leads", "/leads/a"], index: 1 };
    expect(recordNavigation(stack, "/leads/a", "load")).toBe(stack);
    expect(recordNavigation(stack, "/blog", "load")).toEqual(emptyStack("/blog"));
  });

  it("adds a link to the trail and drops forward entries", () => {
    const stack = { entries: ["/leads", "/leads/a", "/r/x"], index: 1 };
    expect(recordNavigation(stack, "/pipeline", "push")).toEqual({ entries: ["/leads", "/leads/a", "/pipeline"], index: 2 });
  });

  it("replaces the current entry for in-place updates", () => {
    const stack = { entries: ["/overview", "/leads"], index: 1 };
    expect(recordNavigation(stack, "/leads?q=dental", "replace")).toEqual({
      entries: ["/overview", "/leads?q=dental"],
      index: 1,
    });
  });

  it("follows Back and Forward", () => {
    const stack = { entries: ["/leads?q=a", "/leads/a"], index: 1 };
    const back = recordNavigation(stack, "/leads?q=a", "pop");
    expect(back.index).toBe(0);
    expect(recordNavigation(back, "/leads/a", "pop").index).toBe(1);
  });

  it("starts over when Back lands somewhere it did not record", () => {
    expect(recordNavigation({ entries: ["/a", "/b"], index: 1 }, "/elsewhere", "pop")).toEqual(emptyStack("/elsewhere"));
  });

  it("caps the trail", () => {
    let stack = emptyStack("/0");
    for (let i = 1; i <= 60; i++) stack = recordNavigation(stack, `/${i}`, "push");
    expect(stack.entries).toHaveLength(50);
    expect(stack.entries[stack.index]).toBe("/60");
  });
});

describe("previousEntry", () => {
  it("is the page before this one, or null at the start of the trail", () => {
    expect(previousEntry({ entries: ["/leads?q=a", "/leads/a"], index: 1 })).toBe("/leads?q=a");
    expect(previousEntry(emptyStack("/leads/a"))).toBeNull();
    expect(previousEntry(null)).toBeNull();
  });
});

describe("samePath", () => {
  it("compares paths without the query", () => {
    expect(samePath("/leads?q=a", "/leads")).toBe(true);
    expect(samePath("/leads", "/leads/a")).toBe(false);
  });
});

describe("parseStack", () => {
  it("reads a valid stack and rejects anything else", () => {
    expect(parseStack(JSON.stringify({ entries: ["/a"], index: 0 }))).toEqual({ entries: ["/a"], index: 0 });
    expect(parseStack("not json")).toBeNull();
    expect(parseStack(JSON.stringify({ entries: ["/a"], index: 3 }))).toBeNull();
    expect(parseStack(null)).toBeNull();
  });
});
