import { describe, expect, it, vi } from "vitest";
import { checkLinks, sampleLinks } from "./links";

const page = (n: number) => `https://acme.com/page-${n}`;

describe("sampleLinks", () => {
  it("keeps every link under the limit", () => {
    expect(sampleLinks([page(1), page(2), page(1)])).toEqual([page(1), page(2)]);
  });

  it("skips files and feeds", () => {
    expect(sampleLinks(["https://acme.com/menu.pdf", "https://acme.com/feed/", "https://acme.com/logo.png", page(1)])).toEqual([
      page(1),
    ]);
  });

  it("spreads the sample across a long list", () => {
    const links = Array.from({ length: 100 }, (_, i) => page(i));
    const sample = sampleLinks(links, 10);
    expect(sample).toHaveLength(10);
    expect(sample[0]).toBe(page(0));
    expect(sample[9]).toBe(page(90));
  });
});

describe("checkLinks", () => {
  it("reports 404s and unreachable pages", async () => {
    const fetchImpl = vi.fn(async (url: string) => {
      if (url.endsWith("-2")) return new Response(null, { status: 404 });
      if (url.endsWith("-3")) throw new TypeError("fetch failed");
      return new Response(null, { status: 200 });
    });
    const result = await checkLinks([page(1), page(2), page(3)], fetchImpl);
    expect(result).toEqual({
      checked: 3,
      broken: [
        { url: page(2), status: 404 },
        { url: page(3), status: null },
      ],
    });
  });

  it("confirms a failed HEAD with GET", async () => {
    const fetchImpl = vi.fn(async (_url: string, init?: RequestInit) =>
      new Response(null, { status: init?.method === "HEAD" ? 405 : 200 }),
    );
    expect(await checkLinks([page(1)], fetchImpl)).toEqual({ checked: 1, broken: [] });
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it("does not count bot protection as broken", async () => {
    const fetchImpl = vi.fn(async () => new Response(null, { status: 403 }));
    expect((await checkLinks([page(1)], fetchImpl)).broken).toEqual([]);
  });

  it("counts server errors as broken", async () => {
    const fetchImpl = vi.fn(async () => new Response(null, { status: 503 }));
    expect((await checkLinks([page(1)], fetchImpl)).broken).toEqual([{ url: page(1), status: 503 }]);
  });

  it("checks nothing when there are no links", async () => {
    expect(await checkLinks([], vi.fn())).toEqual({ checked: 0, broken: [] });
  });
});
