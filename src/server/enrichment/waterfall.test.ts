import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { hasDirectContact, hasReachableContact, runContactWaterfall, type WaterfallBusiness, type WaterfallDeps } from "./waterfall";

const read = (name: string) => JSON.parse(readFileSync(join(__dirname, "__fixtures__", name), "utf8")) as unknown;
/** Recorded Context.dev answers for one Austin plumber. */
const mapsPlace = read("context-dev-maps-place.json");
const directory = read("context-dev-directory-search.json");

const business = (overrides: Partial<WaterfallBusiness> = {}): WaterfallBusiness => ({
  name: "Clarke Kent Plumbing",
  address: "1408 W Ben White Blvd, Austin, TX 78704",
  city: "Austin",
  countryCode: "US",
  latitude: 30.228483,
  longitude: -97.7812406,
  domain: null,
  website: null,
  listing: { name: "OpenStreetMap", phone: null, email: null, socials: [] },
  ...overrides,
});

function deps(overrides: Partial<WaterfallDeps> = {}) {
  const steps: string[] = [];
  const base: WaterfallDeps = {
    step: async (id, fn) => {
      steps.push(id);
      return fn();
    },
    fetchHtml: vi.fn(async () => null),
    scrapeHtml: null,
    isPublicHost: vi.fn(async () => true),
    onCost: vi.fn(async () => undefined),
    resolveMx: vi.fn(async () => []),
    lookupMaps: vi.fn(async () => ({ data: mapsPlace, credits: 1 })),
    searchDirectories: vi.fn(async () => ({ data: directory, credits: 1 })),
  };
  return { deps: { ...base, ...overrides }, steps };
}

describe("runContactWaterfall", () => {
  it("stops at the listing when it already has a phone, and pays for nothing", async () => {
    const { deps: d } = deps();
    const result = await runContactWaterfall(
      { business: business({ listing: { name: "OpenStreetMap", phone: "+1 512 477 2200", email: null, socials: [] } }), homepage: null },
      d,
    );
    expect(result).toMatchObject({ reachable: true, steps: ["listing"] });
    expect(d.lookupMaps).not.toHaveBeenCalled();
    expect(d.onCost).not.toHaveBeenCalled();
  });

  it("keeps looking past a listed Instagram page for a phone, and keeps the page", async () => {
    const { deps: d } = deps();
    const socials = [{ type: "instagram", url: "https://instagram.com/clarkekentplumbing" }];
    const result = await runContactWaterfall({ business: business({ listing: { name: "OpenStreetMap", phone: null, email: null, socials } }), homepage: null }, d);
    expect(result.reachable).toBe(true);
    expect(result.steps).toEqual(["listing", "maps"]);
    expect(result.contacts.map((c) => c.kind).sort()).toEqual(["phone", "social"]);
  });

  it("counts a social page as a way in when no lookup finds a phone", async () => {
    const empty = vi.fn(async () => ({ data: { results: [] }, credits: 1 }));
    const { deps: d } = deps({ lookupMaps: empty, searchDirectories: empty });
    const socials = [{ type: "facebook", url: "https://www.facebook.com/clarkekentplumbing" }];
    const result = await runContactWaterfall({ business: business({ listing: { name: "OpenStreetMap", phone: null, email: null, socials } }), homepage: null }, d);
    expect(result).toMatchObject({ reachable: true, steps: ["listing", "maps", "directory"], failed: [] });
  });

  it("looks up the Maps listing next, records its cost, and stops when it has a phone", async () => {
    const { deps: d } = deps();
    const result = await runContactWaterfall({ business: business(), homepage: null }, d);
    expect(result.steps).toEqual(["listing", "maps"]);
    expect(result.reachable).toBe(true);
    expect(result.contacts).toContainEqual(expect.objectContaining({ kind: "phone", value: "(512) 477-2200", sourceUrl: "Google Maps" }));
    expect(d.onCost).toHaveBeenCalledWith("contacts_maps", 1);
    expect(d.searchDirectories).not.toHaveBeenCalled();
  });

  it("falls through to directory listings when Maps has nothing, without duplicates", async () => {
    const { deps: d } = deps({ lookupMaps: vi.fn(async () => ({ data: { results: [] }, credits: 1 })) });
    const result = await runContactWaterfall({ business: business(), homepage: null }, d);
    expect(result.steps).toEqual(["listing", "maps", "directory"]);
    expect(result.reachable).toBe(true);
    expect(d.onCost).toHaveBeenCalledWith("contacts_directory", 1);
    const phones = result.contacts.filter((c) => c.kind === "phone").map((c) => c.value.replace(/\D/g, ""));
    expect(new Set(phones).size).toBe(phones.length);
  });

  it("reports no way to reach the business when every step comes back empty, and reports a failed step", async () => {
    const onError = vi.fn();
    const { deps: d } = deps({
      lookupMaps: vi.fn(async () => {
        throw new Error("timeout");
      }),
      searchDirectories: vi.fn(async () => ({ data: { results: [] }, credits: 1 })),
      onError,
    });
    const result = await runContactWaterfall({ business: business(), homepage: null }, d);
    expect(result).toEqual({ contacts: [], steps: ["listing", "maps", "directory"], failed: ["maps"], reachable: false });
    expect(onError).toHaveBeenCalledWith("maps", expect.objectContaining({ message: "timeout" }));
    expect(d.onCost).toHaveBeenCalledTimes(1);
  });

  it("reads the business's own home page for free before any paid lookup", async () => {
    const html = `<html><body><a href="mailto:dispatch@clarkekentplumbing.com">Email us</a></body></html>`;
    const { deps: d, steps } = deps({
      fetchHtml: vi.fn(async (url: string) => ({ html, finalUrl: url })),
      resolveMx: vi.fn(async () => [{ exchange: "mx.clarkekentplumbing.com", priority: 10 }]),
    });
    const result = await runContactWaterfall(
      { business: business({ website: "https://www.clarkekentplumbing.com/", domain: "clarkekentplumbing.com" }), homepage: null },
      d,
    );
    expect(steps[0]).toBe("contacts-home");
    expect(result).toMatchObject({ reachable: true, steps: ["listing", "website"] });
    expect(d.lookupMaps).not.toHaveBeenCalled();
  });

  it("skips paid steps when Context.dev is not set up", async () => {
    const { deps: d } = deps({ lookupMaps: null, searchDirectories: null });
    expect(await runContactWaterfall({ business: business(), homepage: null }, d)).toEqual({ contacts: [], steps: ["listing"], failed: [], reachable: false });
  });
});

describe("hasReachableContact", () => {
  const plain = { label: null, source: "listing" as const, sourceUrl: null, confidence: "high" as const, emailKind: null, mxValid: null };
  it("needs a real channel", () => {
    expect(hasReachableContact([{ ...plain, kind: "person", value: "Ada Obi" }])).toBe(false);
    expect(hasReachableContact([{ ...plain, kind: "social", value: "https://x.com/a", label: "x" }])).toBe(false);
    expect(hasReachableContact([{ ...plain, kind: "phone", value: "123" }])).toBe(false);
    expect(hasReachableContact([{ ...plain, kind: "phone", value: "0706 350 9207" }])).toBe(true);
  });
});

describe("hasDirectContact", () => {
  const plain = { label: null, source: "listing" as const, sourceUrl: null, confidence: "high" as const, emailKind: null, mxValid: null };
  it("wants an email, a phone or WhatsApp, not a page", () => {
    expect(hasDirectContact([{ ...plain, kind: "social", value: "https://facebook.com/a", label: "facebook" }])).toBe(false);
    expect(hasDirectContact([{ ...plain, kind: "form", value: "https://a.com/contact" }])).toBe(false);
    expect(hasDirectContact([{ ...plain, kind: "phone", value: "+234 809 222 2268" }])).toBe(true);
    expect(hasDirectContact([{ ...plain, kind: "email", value: "hi@a.com" }])).toBe(true);
  });
});
