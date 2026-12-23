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

  it("only notes a missing home page form when a contact page or booking is linked", () => {
    const contactPage = withHtml({ forms: { total: 0, contactForms: 0 }, emailLinks: [], contactPageLink: true });
    expect(contactPage.issues).toMatchObject([
      { code: "no_contact_form", severity: "low", title: "No enquiry form on the home page" },
    ]);
    const bookingOnly = withHtml({ forms: { total: 0, contactForms: 0 }, emailLinks: [], contactPageLink: false });
    expect(bookingOnly.issues).toMatchObject([{ code: "no_contact_form", severity: "low" }]);
  });

  it("flags a phone number that cannot be tapped", () => {
    expect(withHtml({ phoneLinks: [] }).issues).toMatchObject([{ code: "no_click_to_call", severity: "high" }]);
  });

  it("accepts a quote request instead of booking", () => {
    expect(withHtml({ booking: { providers: [], hasBookingLink: false }, quoteRequest: true }).issues).toEqual([]);
    expect(withHtml({ booking: { providers: [], hasBookingLink: false }, quoteRequest: false }).issues[0].code).toBe(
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
