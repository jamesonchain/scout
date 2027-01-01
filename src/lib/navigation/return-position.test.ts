import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  leavesPage,
  notePop,
  POP_WINDOW_MS,
  poppedTo,
  readReturnSnapshot,
  RETURN_TTL_MS,
  shouldRestore,
  writeReturnSnapshot,
  type ReturnSnapshot,
} from "./return-position";

const NOW = 1_800_000_000_000;
const snapshot = (over: Partial<ReturnSnapshot> = {}): ReturnSnapshot => ({
  path: "/leads",
  search: "?q=bakery",
  visit: "_b_3_",
  y: 1200,
  scrollers: {},
  itemId: "lead_1",
  extra: null,
  at: NOW - 5_000,
  ...over,
});
const here = { path: "/leads", search: "?q=bakery", visit: "_b_3_" };
const sameVisit = { firstSinceLoad: false, popped: false, loadedByHistory: false };

describe("shouldRestore", () => {
  it("restores a Back to the same visit and view", () => {
    expect(shouldRestore(snapshot(), here, NOW, sameVisit)).toBe(true);
    expect(shouldRestore(snapshot({ search: "q=bakery" }), here, NOW, sameVisit)).toBe(true);
  });

  it("starts at the top on a fresh visit, a different view or an old position", () => {
    expect(shouldRestore(null, here, NOW, sameVisit)).toBe(false);
    expect(shouldRestore(snapshot({ visit: "_b_1_" }), here, NOW, sameVisit)).toBe(false);
    expect(shouldRestore(snapshot({ search: "?q=dentist" }), here, NOW, sameVisit)).toBe(false);
    expect(shouldRestore(snapshot({ path: "/searches" }), here, NOW, sameVisit)).toBe(false);
    expect(shouldRestore(snapshot({ at: NOW - RETURN_TTL_MS - 1 }), here, NOW, sameVisit)).toBe(false);
  });

  it("after a page load, needs a noted Back or a browser back load, not a chance visit match", () => {
    const loaded = { firstSinceLoad: true, popped: false, loadedByHistory: false };
    expect(shouldRestore(snapshot(), here, NOW, loaded)).toBe(false);
    expect(shouldRestore(snapshot(), here, NOW, { ...loaded, popped: true })).toBe(true);
    expect(shouldRestore(snapshot({ visit: "_b_9_" }), here, NOW, { ...loaded, loadedByHistory: true })).toBe(true);
  });
});

describe("leavesPage", () => {
  const anchor = (href: string, extra: Partial<HTMLAnchorElement> = {}) =>
    ({ href, target: "", hasAttribute: () => false, ...extra }) as unknown as HTMLAnchorElement;
  const click = (extra: Partial<MouseEvent> = {}) =>
    ({ button: 0, metaKey: false, ctrlKey: false, shiftKey: false, altKey: false, ...extra }) as MouseEvent;
  const page = { origin: "https://tryscout.website", path: "/leads" };

  it("counts an in-app link to another page", () => {
    expect(leavesPage(anchor("https://tryscout.website/leads/lead_1"), click(), page)).toBe(true);
    expect(leavesPage(anchor("/pipeline"), click(), page)).toBe(true);
  });

  it("ignores new tabs, downloads, other sites and the same page", () => {
    expect(leavesPage(anchor("/leads/lead_1"), click({ metaKey: true }), page)).toBe(false);
    expect(leavesPage(anchor("/leads/lead_1"), click({ button: 1 }), page)).toBe(false);
    expect(leavesPage(anchor("/leads/lead_1", { target: "_blank" }), click(), page)).toBe(false);
    expect(leavesPage(anchor("/m/x/pdf", { hasAttribute: (name: string) => name === "download" }), click(), page)).toBe(false);
    expect(leavesPage(anchor("https://example.com/"), click(), page)).toBe(false);
    expect(leavesPage(anchor("/leads?q=x"), click(), page)).toBe(false);
  });
});

describe("storage", () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    vi.stubGlobal("window", {
      sessionStorage: {
        getItem: (key: string) => store.get(key) ?? null,
        setItem: (key: string, value: string) => void store.set(key, value),
        removeItem: (key: string) => void store.delete(key),
      },
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it("keeps one position per list and drops a malformed one", () => {
    writeReturnSnapshot("leads", snapshot());
    expect(readReturnSnapshot("leads")).toEqual(snapshot());
    expect(readReturnSnapshot("searches")).toBeNull();
    window.sessionStorage.setItem("scout:return:pipeline", "{not json");
    expect(readReturnSnapshot("pipeline")).toBeNull();
  });

  it("notes a Back to a URL for a short while", () => {
    notePop("/leads?q=bakery", NOW);
    expect(poppedTo("/leads?q=bakery", NOW + 1_000)).toBe(true);
    expect(poppedTo("/leads", NOW + 1_000)).toBe(false);
    expect(poppedTo("/leads?q=bakery", NOW + POP_WINDOW_MS + 1)).toBe(false);
  });
});
