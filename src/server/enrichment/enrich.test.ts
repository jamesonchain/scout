import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { type EnrichDeps, MAX_EXTRA_PAGES, enrichContacts } from "./enrich";

const fixture = (name: string) => readFileSync(join(__dirname, "../../lib/contacts/__fixtures__", name), "utf8");
const home = { url: "https://www.headrowdental.com/", html: fixture("headrow-home.html") };
const recorded: Record<string, string> = {
  "https://www.headrowdental.com/contact": fixture("headrow-contact.html"),
  "https://www.headrowdental.com/about/team": fixture("headrow-team.html"),
};

function deps(overrides: Partial<EnrichDeps> = {}) {
  const steps: string[] = [];
  const base: EnrichDeps = {
    step: async (id, fn) => {
      steps.push(id);
      return fn();
    },
    fetchHtml: vi.fn(async (url: string) => (recorded[url] ? { html: recorded[url]!, finalUrl: url } : null)),
    scrapeHtml: vi.fn(async (url: string) => ({ html: recorded[url] ?? "<a href='/'>x</a>", finalUrl: url, credits: 1 })),
    isPublicHost: vi.fn(async () => true),
    onCost: vi.fn(async () => undefined),
    resolveMx: vi.fn(async () => [{ exchange: "mx.headrowdental.com", priority: 10 }]),
  };
  return { deps: { ...base, ...overrides }, steps };
}

describe("enrichContacts", () => {
  it("reads the contact and team pages the home page links to, for free when it can", async () => {
    const { deps: d, steps } = deps();
    const contacts = await enrichContacts({ siteDomain: "headrowdental.com", homepage: home, listing: null }, d);
    expect(steps).toEqual(["contacts-page-0", "contacts-page-1", "contacts-mx"]);
    expect(d.fetchHtml).toHaveBeenCalledTimes(MAX_EXTRA_PAGES);
    expect(d.scrapeHtml).not.toHaveBeenCalled();
    expect(d.onCost).not.toHaveBeenCalled();
    expect(contacts.filter((c) => c.kind === "person").map((c) => c.value)).toEqual(["Dr Aman Bharti", "Mikael Rashid"]);
    expect(contacts.find((c) => c.kind === "email")).toMatchObject({ mxValid: true, confidence: "high" });
  });

  it("pays for a rendered scrape only when the plain download fails, and records it", async () => {
    const { deps: d } = deps({ fetchHtml: vi.fn(async () => null) });
    await enrichContacts({ siteDomain: "headrowdental.com", homepage: home, listing: null }, d);
    expect(d.scrapeHtml).toHaveBeenCalledTimes(2);
    expect(d.onCost).toHaveBeenCalledWith("contacts_scrape", 1);
  });

  it("skips pages on private hosts and pages that fail", async () => {
    const { deps: d } = deps({ isPublicHost: vi.fn(async () => false) });
    const contacts = await enrichContacts({ siteDomain: "headrowdental.com", homepage: home, listing: null }, d);
    expect(d.fetchHtml).not.toHaveBeenCalled();
    expect(contacts.some((c) => c.kind === "person")).toBe(false);

    const broken = deps({ fetchHtml: vi.fn(async () => Promise.reject(new Error("boom"))), scrapeHtml: null });
    await expect(enrichContacts({ siteDomain: "headrowdental.com", homepage: home, listing: null }, broken.deps)).resolves.toBeDefined();
  });

  it("works from the listing alone when there is no website", async () => {
    const { deps: d, steps } = deps();
    const contacts = await enrichContacts(
      { siteDomain: null, homepage: null, listing: { name: "OpenStreetMap", phone: "+2348012345678", email: null, socials: [] } },
      d,
    );
    expect(steps).toEqual(["contacts-mx"]);
    expect(contacts).toEqual([expect.objectContaining({ kind: "phone", source: "listing", sourceUrl: "OpenStreetMap" })]);
  });
});
