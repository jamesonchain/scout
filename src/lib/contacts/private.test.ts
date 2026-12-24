import { describe, expect, it } from "vitest";
import { isPersonalProfile, looksLikePrivateEmail } from "./private";

describe("looksLikePrivateEmail", () => {
  it("keeps addresses on the business's own or any non mailbox domain", () => {
    expect(looksLikePrivateEmail("jane@acmeplumbing.com", "Acme Plumbing")).toBe(false);
    expect(looksLikePrivateEmail("jane.doe@agency.io", "Acme Plumbing")).toBe(false);
  });

  it("keeps shared inboxes on mailbox providers", () => {
    expect(looksLikePrivateEmail("info@gmail.com", "Acme Plumbing")).toBe(false);
    expect(looksLikePrivateEmail("Bookings@Yahoo.com", "Acme Plumbing")).toBe(false);
  });

  it("keeps mailbox addresses named after the business", () => {
    expect(looksLikePrivateEmail("joesplumbing@gmail.com", "Joe's Plumbing")).toBe(false);
    expect(looksLikePrivateEmail("bella.salon.lagos@gmail.com", "Bella Salon")).toBe(false);
    expect(looksLikePrivateEmail("cafemuller@gmx.de", "Café Müller")).toBe(false);
  });

  it("flags mailbox addresses that name no part of the business", () => {
    expect(looksLikePrivateEmail("jsmith1982@gmail.com", "Acme Plumbing")).toBe(true);
    expect(looksLikePrivateEmail("john.smith@hotmail.co.uk", "The Plumbing Company Ltd")).toBe(true);
  });

  it("ignores generic name words", () => {
    expect(looksLikePrivateEmail("bestservices@gmail.com", "Acme Services")).toBe(true);
  });
});

describe("isPersonalProfile", () => {
  it("flags LinkedIn people, not companies or other networks", () => {
    expect(isPersonalProfile("https://www.linkedin.com/in/jane-doe")).toBe(true);
    expect(isPersonalProfile("https://uk.linkedin.com/in/jane-doe/")).toBe(true);
    expect(isPersonalProfile("https://www.linkedin.com/company/acme")).toBe(false);
    expect(isPersonalProfile("https://www.instagram.com/acme")).toBe(false);
    expect(isPersonalProfile("not a url")).toBe(false);
  });
});
