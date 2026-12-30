import { describe, expect, it } from "vitest";
import { scoreConversion } from "./conversion";
import { healthyInput, healthySignals } from "./test-helpers";

const withHtml = (overrides: Parameters<typeof healthySignals>[0]) =>
  scoreConversion(healthyInput({ html: healthySignals(overrides) }));

describe("scoreConversion", () => {
  it("scores a site with every path 100", () => {
    expect(scoreConversion(healthyInput())).toEqual({ score: 100, issues: [] });
  });

  it("has no score without HTML", () => {
    expect(scoreConversion(healthyInput({ html: null })).score).toBeNull();
  });

  it("flags a missing contact form, softer when there is an email link", () => {
    const nowhereElse = { contactPageLink: false, booking: { providers: [], hasBookingLink: false }, quoteRequest: true };
    expect(withHtml({ ...nowhereElse, forms: { total: 0, contactForms: 0 }, emailLinks: [] }).issues[0]).toMatchObject({
      code: "no_contact_form",
      severity: "high",
    });
    expect(withHtml({ ...nowhereElse, forms: { total: 1, contactForms: 0 } }).issues[0]).toMatchObject({
      severity: "medium",
    });
  });

  it("says a form isn't on the homepage, not that it's missing, when a linked page wasn't read", () => {
    const contactPage = withHtml({ forms: { total: 0, contactForms: 0 }, emailLinks: [], contactPageLink: true });
    expect(contactPage.issues).toMatchObject([
      { code: "contact_form_off_homepage", severity: "low", title: "Contact form not found on the homepage" },
    ]);
    expect(contactPage.issues[0]!.description).toContain("couldn't check the contact page");
    const noContactPage = withHtml({ forms: { total: 0, contactForms: 0 }, emailLinks: [], contactPageLink: false });
    expect(noContactPage.issues).toMatchObject([{ code: "no_contact_form", severity: "high", title: "No contact form found" }]);
    expect(noContactPage.issues[0]!.description).toMatch(/^Scout checked the homepage and found no contact form/);
  });

  it("names the page a form was found on", () => {
    const result = scoreConversion(
      healthyInput({
        html: healthySignals({ forms: { total: 0, contactForms: 0 } }),
        pages: {
          checked: ["/", "/s/order"],
          unread: [],
          found: { contactForm: "/s/order", phoneLink: "/", booking: "/", ordering: null, quote: null },
        },
      }),
    );
    expect(result.issues).toMatchObject([{ code: "contact_form_off_homepage", title: "Contact form not on the homepage", severity: "low" }]);
    expect(result.issues[0]!.description).toContain("There's a contact form on /s/order");
  });

  it("says a tap to call link or booking button far down the homepage is only visible after scrolling on phones", () => {
    const low = withHtml({ phoneTop: { phoneLink: 2400, action: 1900 } });
    expect(low.issues.map((i) => i.title)).toEqual([
      "Tap to call only visible after scrolling on phones",
      "Booking button only visible after scrolling on phones",
    ]);
    expect(low.issues.every((i) => i.severity === "low")).toBe(true);
    // Near the first screen, or where Scout couldn't place it, nothing is said.
    expect(withHtml({ phoneTop: { phoneLink: 900, action: null } }).issues).toEqual([]);
  });

  it("counts online ordering as a way to buy", () => {
    expect(withHtml({ booking: { providers: [], hasBookingLink: false }, quoteRequest: false, ordering: true }).issues).toEqual([]);
  });

  it("flags a phone number that cannot be tapped", () => {
    expect(withHtml({ phoneLinks: [], contactPageLink: false }).issues).toMatchObject([
      { code: "no_click_to_call", severity: "high", title: "No tap to call link found" },
    ]);
  });

  it("accepts a quote request instead of booking", () => {
    expect(withHtml({ booking: { providers: [], hasBookingLink: false }, quoteRequest: true }).issues).toEqual([]);
    expect(withHtml({ booking: { providers: [], hasBookingLink: false }, quoteRequest: false, contactPageLink: false }).issues[0].code).toBe(
      "no_online_booking",
    );
  });

  it("scores a site with no conversion paths 25", () => {
    const result = withHtml({
      forms: { total: 0, contactForms: 0 },
      contactPageLink: false,
      emailLinks: [],
      phoneLinks: [],
      booking: { providers: [], hasBookingLink: false },
      quoteRequest: false,
    });
    expect(result.score).toBe(25);
    expect(result.issues).toHaveLength(3);
  });
});
