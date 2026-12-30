import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { extractHtmlSignals } from "./html/signals";
import { checkKeyPages, type KeyPageDeps } from "./pages";
import { scoreConversion } from "./scoring/conversion";
import { healthyInput } from "./scoring/test-helpers";

const fixture = (name: string) => readFileSync(path.join(__dirname, "__fixtures__/pages", name), "utf8");
const NOW = new Date("2026-12-30T12:00:00Z");
const SITE = "https://www.rosebakery.com";

/** A site made of fixture pages, read the way a scan reads it. */
function site(pages: Record<string, string>, options: { robots?: string; render?: Record<string, string> } = {}) {
  const fetched: string[] = [];
  const rendered: string[] = [];
  const waits: number[] = [];
  const costs: [string, number][] = [];
  const deps: KeyPageDeps = {
    step: (_id, run) => run(),
    fetchHtml: async (url) => {
      fetched.push(new URL(url).pathname);
      const name = pages[new URL(url).pathname];
      return name ? { html: fixture(name), finalUrl: url } : null;
    },
    fetchRobots: async () => options.robots ?? null,
    render: options.render
      ? async (url) => {
          rendered.push(new URL(url).pathname);
          return { html: fixture(options.render![new URL(url).pathname]!), finalUrl: url, credits: 1 };
        }
      : null,
    isPublicHost: async () => true,
    onCost: async (operation, credits) => void costs.push([operation, credits]),
    sleep: async (ms) => void waits.push(ms),
    now: () => NOW,
  };
  const homeUrl = `${SITE}/`;
  const signals = extractHtmlSignals(fixture(pages["/"]!), homeUrl, NOW);
  return {
    fetched,
    rendered,
    waits,
    costs,
    signals,
    async score() {
      const found = await checkKeyPages({ url: homeUrl, signals }, deps);
      return { pages: found, ...scoreConversion(healthyInput({ url: homeUrl, html: signals, pages: found })) };
    },
  };
}

describe("checking a site's key pages before saying something is missing", () => {
  it("finds the form on a linked contact page and says it isn't on the homepage", async () => {
    const bakery = site({ "/": "bakery-home.html", "/contact": "bakery-contact.html" });
    expect(bakery.signals.keyLinks?.map((l) => [new URL(l.url).pathname, l.kind])).toEqual([
      ["/contact", "contact"],
      ["/s/order", "order"],
      ["/menu", "menu"],
    ]);
    const { pages, issues } = await bakery.score();
    expect(pages.checked).toEqual(["/", "/contact"]);
    expect(pages.found.contactForm).toBe("/contact");
    // Once the form was found there was nothing left to look for.
    expect(bakery.fetched).toEqual(["/contact"]);
    expect(issues).toHaveLength(1);
    expect(issues[0]).toMatchObject({ code: "contact_form_off_homepage", severity: "low", title: "Contact form not on the homepage" });
    expect(issues[0]!.description).toContain("There's a contact form on /contact");
    for (const issue of issues) expect(`${issue.title} ${issue.description}`).not.toMatch(/\bmissing\b|^No contact form/i);
  });

  it("reads a form a site builder draws with scripts from its page data, as Square Online does", async () => {
    const bakery = site({ "/": "bakery-home.html", "/s/order": "square-order.html" });
    const { pages, issues } = await bakery.score();
    expect(pages.found.contactForm).toBe("/s/order");
    expect(issues[0]).toMatchObject({ title: "Contact form not on the homepage" });
  });

  it("renders a page built by scripts when the plain download shows nothing, and records the credit", async () => {
    const bakery = site({ "/": "bakery-home.html" }, { render: { "/contact": "bakery-contact.html" } });
    const { pages } = await bakery.score();
    expect(bakery.rendered).toEqual(["/contact"]);
    expect(bakery.costs).toEqual([["scan_key_page", 1]]);
    expect(pages.found.contactForm).toBe("/contact");
  });

  it("says there is no form only when no page Scout read has one, naming the pages it read", async () => {
    const bakery = site({ "/": "bakery-home.html", "/contact": "bakery-contact-no-form.html", "/s/order": "bakery-contact-no-form.html", "/menu": "bakery-contact-no-form.html" });
    const { pages, issues } = await bakery.score();
    expect(pages.checked).toEqual(["/", "/contact", "/s/order", "/menu"]);
    expect(issues).toMatchObject([{ code: "no_contact_form", title: "No contact form found", severity: "high" }]);
    expect(issues[0]!.description).toBe(
      "Scout checked the homepage and 3 linked pages (/contact, /s/order, /menu) and found no contact form, so anyone who doesn't want to call has no way to send an enquiry.",
    );
  });

  it("never reads a page robots.txt asks bots to skip, and waits the Crawl-delay between pages", async () => {
    const bakery = site(
      { "/": "bakery-home.html", "/contact": "bakery-contact.html", "/s/order": "bakery-contact-no-form.html", "/menu": "bakery-contact-no-form.html" },
      { robots: "User-agent: *\nDisallow: /contact\nCrawl-delay: 2\n" },
    );
    const { pages, issues } = await bakery.score();
    expect(bakery.fetched).not.toContain("/contact");
    expect(pages.unread).toEqual(["/contact"]);
    expect(bakery.waits).toEqual([2000, 2000]);
    expect(issues[0]).toMatchObject({ code: "contact_form_off_homepage", title: "Contact form not found on the homepage" });
    expect(issues[0]!.description).toContain("couldn't check /contact");
  });

  it("reads no extra pages from a site whose Crawl-delay is longer than Scout waits", async () => {
    const bakery = site({ "/": "bakery-home.html", "/contact": "bakery-contact.html" }, { robots: "User-agent: *\nCrawl-delay: 30\n" });
    const { pages } = await bakery.score();
    expect(bakery.fetched).toEqual([]);
    expect(pages.unread).toEqual(["/contact", "/s/order", "/menu"]);
  });

  it("never follows a page that redirects to another site", async () => {
    const bakery = site({ "/": "bakery-home.html" });
    const { pages } = await checkKeyPagesOffSite(bakery.signals);
    expect(pages.checked).toEqual(["/"]);
  });

  it("says a phone link and booking far down a long homepage are only visible after scrolling on phones", async () => {
    const dentist = site({ "/": "dentist-long-home.html" });
    expect(dentist.signals.phoneTop!.phoneLink).toBeGreaterThan(1500);
    const { issues } = await dentist.score();
    expect(issues.map((i) => i.title)).toEqual([
      "Tap to call only visible after scrolling on phones",
      "Booking button only visible after scrolling on phones",
    ]);
  });

  it("places a header's call button on the first screen", () => {
    const bakery = site({ "/": "bakery-home.html" });
    expect(bakery.signals.phoneTop).toEqual({ phoneLink: 0, action: expect.any(Number) });
    expect(bakery.signals.phoneTop!.action!).toBeLessThan(400);
  });
});

async function checkKeyPagesOffSite(signals: ReturnType<typeof extractHtmlSignals>) {
  const pages = await checkKeyPages(
    { url: `${SITE}/`, signals },
    {
      step: (_id, run) => run(),
      fetchHtml: async () => ({ html: fixture("bakery-contact.html"), finalUrl: "https://elsewhere.com/contact" }),
      fetchRobots: async () => null,
      render: null,
      isPublicHost: async () => true,
      onCost: async () => undefined,
      sleep: async () => undefined,
      now: () => NOW,
    },
  );
  return { pages };
}
