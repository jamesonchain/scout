import { describe, expect, it } from "vitest";
import { createSequenceMatcher, isTypingTarget } from "@/lib/keyboard";

describe("createSequenceMatcher", () => {
  const sequences = [
    { keys: ["g", "o"] as [string, string], value: "/overview" },
    { keys: ["g", "s"] as [string, string], value: "/searches" },
  ];

  it("matches a two-key sequence", () => {
    const match = createSequenceMatcher(sequences);
    expect(match("g", 0)).toBeNull();
    expect(match("o", 300)).toBe("/overview");
  });

  it("ignores case", () => {
    const match = createSequenceMatcher(sequences);
    match("G", 0);
    expect(match("S", 100)).toBe("/searches");
  });

  it("expires the first key after the window", () => {
    const match = createSequenceMatcher(sequences, 1000);
    match("g", 0);
    expect(match("o", 1500)).toBeNull();
  });

  it("resets after an unrelated key", () => {
    const match = createSequenceMatcher(sequences);
    match("g", 0);
    expect(match("x", 100)).toBeNull();
    expect(match("o", 200)).toBeNull();
  });

  it("allows restarting the sequence", () => {
    const match = createSequenceMatcher(sequences);
    match("g", 0);
    match("g", 100);
    expect(match("s", 200)).toBe("/searches");
  });
});

describe("isTypingTarget", () => {
  it("treats inputs and textareas as typing", () => {
    expect(isTypingTarget({ tagName: "INPUT" } as unknown as EventTarget)).toBe(true);
    expect(isTypingTarget({ tagName: "TEXTAREA" } as unknown as EventTarget)).toBe(true);
  });

  it("treats contenteditable as typing", () => {
    expect(isTypingTarget({ tagName: "DIV", isContentEditable: true } as unknown as EventTarget)).toBe(true);
  });

  it("does not treat buttons or null as typing", () => {
    expect(isTypingTarget({ tagName: "BUTTON" } as unknown as EventTarget)).toBe(false);
    expect(isTypingTarget(null)).toBe(false);
  });
});
