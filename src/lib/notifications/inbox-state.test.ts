import { describe, expect, it } from "vitest";
import { unreadBadge, withAllRead, withItemRead } from "./inbox-state";

const inbox = {
  unread: 2,
  items: [
    { id: "ntf_a", read: false },
    { id: "ntf_b", read: false },
    { id: "ntf_c", read: true },
  ],
};

describe("unreadBadge", () => {
  it("is empty at zero and caps at 9+", () => {
    expect(unreadBadge(0)).toBe("");
    expect(unreadBadge(3)).toBe("3");
    expect(unreadBadge(9)).toBe("9");
    expect(unreadBadge(42)).toBe("9+");
  });
});

describe("withItemRead", () => {
  it("marks one item and lowers the count", () => {
    const next = withItemRead(inbox, "ntf_a");
    expect(next.unread).toBe(1);
    expect(next.items.map((item) => item.read)).toEqual([true, false, true]);
  });

  it("changes nothing for read or unknown items", () => {
    expect(withItemRead(inbox, "ntf_c")).toBe(inbox);
    expect(withItemRead(inbox, "ntf_x")).toBe(inbox);
  });

  it("never goes below zero when the count was stale", () => {
    expect(withItemRead({ unread: 0, items: [{ id: "a", read: false }] }, "a").unread).toBe(0);
  });
});

describe("withAllRead", () => {
  it("marks everything read", () => {
    const next = withAllRead(inbox);
    expect(next.unread).toBe(0);
    expect(next.items.every((item) => item.read)).toBe(true);
  });
});
