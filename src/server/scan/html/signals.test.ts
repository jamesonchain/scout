import { describe, expect, it } from "vitest";
import scrape from "../__fixtures__/scrape-desktop.json";
import { extractHtmlSignals } from "./signals";

const now = new Date("2026-06-15T00:00:00Z");

const OLD_SITE = `<!DOCTYPE HTML PUBLIC "-//W3C//DTD HTML 4.01 Transitional//EN">
<html><head><title>Joe's Plumbing</title>
<meta name="generator" content="Microsoft FrontPage 6.0">
<script src="/js/jquery-1.4.2.min.js"></script>
<!--[if lt IE 9]><script src="html5shiv.js"></script><![endif]-->
</head>
<body bgcolor="#ffffff">
<table width="800" align="center"><tr><td>
  <table><tr><td><img src="logo.gif"></td></tr></table>
  <p><font color="red">Call now!</font></p><center>Welcome</center>
  <img src="http://joesplumbing.com/van.jpg" alt="Our van">
  <img src="truck.jpg">
  <a href="/about.html">About</a> <a href="services.html#top">Services</a>
  <a href="https://www.facebook.com/joesplumbing">Facebook</a>
  <object data="intro.swf" type="application/x-shockwave-flash"></object>
  <p>Copyright &copy; 2004-2011 Joe's Plumbing</p>
</td></tr></table>
</body></html>`;

const MODERN_SITE = `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Bright Smile Dental | Family Dentist in Austin</title>
<meta name="description" content="Gentle family dentistry in Austin.">
<link rel="canonical" href="https://brightsmile.com/">
<script type="application/ld+json">{"@context":"https://schema.org","@type":"Dentist","name":"Bright Smile",
"address":{"@type":"PostalAddress","streetAddress":"1 Main St"},"aggregateRating":{"@type":"AggregateRating","ratingValue":"4.9"}}</script>
<script src="https://assets.calendly.com/assets/external/widget.js"></script>
</head><body>
<h1>Gentle dentistry for the whole family</h1>
<a href="tel:+1 (512) 555-0100">Call (512) 555-0100</a>
<a href="mailto:Hello@BrightSmile.com?subject=Hi">Email us</a>
<a href="https://calendly.com/brightsmile/cleaning">Book an appointment</a>
<a href="https://www.instagram.com/brightsmile/">Instagram</a>
<section><h2>What our patients say</h2><div class="trustindex-widget"></div></section>
<form class="wpcf7-form"><input name="your-name"><input type="email" name="your-email"><textarea></textarea><button>Send</button></form>
<form action="/search"><input type="search" name="q"><button>Search</button></form>
<table><thead><tr><th>Day</th><th>Hours</th></tr></thead><tbody><tr><td>Mon</td><td>9–5</td></tr></tbody></table>
<footer>© ${2026} Bright Smile Dental</footer>
</body></html>`;

describe("extractHtmlSignals on an old site", () => {
  const s = extractHtmlSignals(OLD_SITE, "https://joesplumbing.com/", now);

  it("finds design age signals", () => {
    expect(s.hasDoctypeHtml5).toBe(false);
    expect(s.viewport.present).toBe(false);
    expect(s.jquery).toEqual({ present: true, version: "1.4.2" });
    expect(s.layoutTables).toBeGreaterThanOrEqual(1);
    expect(s.legacyMarkup).toEqual(expect.arrayContaining(["<font>", "<center>", "bgcolor"]));
    expect(s.usesFlash).toBe(true);
    expect(s.ieConditionalComments).toBe(true);
    expect(s.copyrightYear).toBe(2011);
    expect(s.generator).toBe("Microsoft FrontPage 6.0");
  });

  it("counts images without alt text", () => {
    expect(s.images).toEqual({ total: 3, missingAlt: 2 });
  });

  it("collects internal links without fragments", () => {
    expect(s.internalLinks).toEqual(["https://joesplumbing.com/about.html", "https://joesplumbing.com/services.html"]);
  });

  it("finds insecure assets on an https page", () => {
    expect(s.mixedContent).toEqual(["http://joesplumbing.com/van.jpg"]);
  });

  it("finds no conversion paths", () => {
    expect(s.forms).toEqual({ total: 0, contactForms: 0 });
    expect(s.phoneLinks).toEqual([]);
    expect(s.booking.hasBookingLink).toBe(false);
    expect(s.contactPageLink).toBe(false);
    expect(s.reviews).toEqual({ widgets: [], hasTestimonials: false });
  });

  it("finds social profiles", () => {
    expect(s.socials).toEqual([{ type: "facebook", url: "https://www.facebook.com/joesplumbing" }]);
  });
});

describe("extractHtmlSignals on a modern site", () => {
  const s = extractHtmlSignals(MODERN_SITE, "https://brightsmile.com/", now);

  it("reads SEO basics", () => {
    expect(s.title).toBe("Bright Smile Dental | Family Dentist in Austin");
    expect(s.metaDescription).toBe("Gentle family dentistry in Austin.");
    expect(s.lang).toBe("en");
    expect(s.canonical).toBe("https://brightsmile.com/");
    expect(s.h1Count).toBe(1);
    expect(s.robotsNoindex).toBe(false);
  });

  it("reads the viewport", () => {
    expect(s.viewport).toEqual({ present: true, content: "width=device-width, initial-scale=1", blocksZoom: false });
    expect(s.hasDoctypeHtml5).toBe(true);
  });

  it("reads structured data", () => {
    expect(s.structuredDataTypes).toEqual(["AggregateRating", "Dentist", "PostalAddress"]);
    expect(s.hasAggregateRating).toBe(true);
    expect(s.hasAddress).toBe(true);
  });

  it("finds conversion paths", () => {
    expect(s.phoneLinks).toEqual(["+15125550100"]);
    expect(s.emailLinks).toEqual(["hello@brightsmile.com"]);
    expect(s.booking).toEqual({ providers: ["Calendly"], hasBookingLink: true });
    expect(s.forms).toEqual({ total: 2, contactForms: 1 });
  });

  it("finds trust signals", () => {
    expect(s.reviews.widgets).toEqual(["Trustindex"]);
    expect(s.reviews.hasTestimonials).toBe(true);
    expect(s.socials).toEqual([{ type: "instagram", url: "https://www.instagram.com/brightsmile/" }]);
  });

  it("does not mistake data tables for layout", () => {
    expect(s.layoutTables).toBe(0);
    expect(s.legacyMarkup).toEqual([]);
    expect(s.jquery.present).toBe(false);
    expect(s.copyrightYear).toBe(2026);
  });

  it("ignores script text in the word count", () => {
    expect(s.wordCount).toBeGreaterThan(20);
    expect(s.wordCount).toBeLessThan(80);
  });
});

describe("extractHtmlSignals on a recorded site", () => {
  const s = extractHtmlSignals(scrape.html.data, scrape.url, now);

  it("reads the recorded roofing site", () => {
    expect(s.title).toContain("A-Denver Roofing");
    expect(s.viewport.present).toBe(true);
    expect(s.phoneLinks.length).toBeGreaterThan(0);
    expect(s.internalLinks.length).toBeGreaterThan(5);
    expect(s.internalLinks.every((l) => l.includes("a-denverroofing.com"))).toBe(true);
  });

  it("detects viewport zoom blocking", () => {
    const blocked = extractHtmlSignals(
      '<meta name="viewport" content="width=device-width, maximum-scale=1, user-scalable=0">',
      "https://x.com/",
      now,
    );
    expect(blocked.viewport.blocksZoom).toBe(true);
  });

  it("flags noindex pages", () => {
    expect(extractHtmlSignals('<meta name="robots" content="noindex, nofollow">', "https://x.com/", now).robotsNoindex).toBe(true);
  });
});

describe("booking wording", () => {
  const booking = (label: string) =>
    extractHtmlSignals(`<!DOCTYPE html><html><body><a href="/go">${label}</a></body></html>`, "https://example.com/", now)
      .booking.hasBookingLink;

  it.each(["Book Appointment", "Book an appointment", "Book your visit", "Schedule Appointment", "Schedule your cleaning", "Request appointment", "Book now", "Online booking"])(
    "counts %s as booking",
    (label) => {
      expect(booking(label)).toBe(true);
    },
  );

  it.each(["Our book club", "Facebook", "Read the booklet", "Appointment policy"])("does not count %s", (label) => {
    expect(booking(label)).toBe(false);
  });
});

describe("booking links", () => {
  const booking = (href: string) =>
    extractHtmlSignals(`<!DOCTYPE html><html><body><a href="${href}">Become a patient</a></body></html>`, "https://example.com/", now)
      .booking.hasBookingLink;

  it.each([
    "https://cdn.powervox.io/scheduler/portal.html?practice=toothbar",
    "/book",
    "/booking/",
    "/appointments",
    "/request-appointment/",
    "https://book.example-dental.com/",
    "/schedule.html",
  ])("counts a link to %s as booking", (href) => {
    expect(booking(href)).toBe(true);
  });

  it.each(["/blog/booking-tips-for-summer", "/books", "/about", "https://facebook.com/bookclub", "/facebook"])(
    "does not count a link to %s",
    (href) => {
      expect(booking(href)).toBe(false);
    },
  );
});

describe("contact page links", () => {
  const contact = (anchor: string) =>
    extractHtmlSignals(`<!DOCTYPE html><html><body>${anchor}</body></html>`, "https://example.com/", now).contactPageLink;

  it.each([
    '<a href="/contact/">Get in touch</a>',
    '<a href="https://example.com/contact-us">Reach us</a>',
    '<a href="/contact.html">Here</a>',
    '<a href="/get-in-touch">Contact us</a>',
  ])("finds %s", (anchor) => {
    expect(contact(anchor)).toBe(true);
  });

  it.each(['<a href="mailto:hi@example.com">Contact</a>', '<a href="/contact-lenses">Lenses</a>', '<a href="/about">About</a>'])(
    "ignores %s",
    (anchor) => {
      expect(contact(anchor)).toBe(false);
    },
  );
});

