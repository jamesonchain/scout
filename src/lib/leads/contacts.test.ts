import { describe, expect, it } from "vitest";
import { collectContacts } from "./contacts";

const business = { phone: "(512) 555-0100", email: null, address: "1 Main St, Austin, TX", website: "https://a.com" };

describe("collectContacts", () => {
  it("lists listing details first", () => {
    expect(collectContacts({ business })).toEqual([
      { type: "phone", value: "(512) 555-0100", source: "listing", href: "tel:5125550100" },
      { type: "address", value: "1 Main St, Austin, TX", source: "listing" },
    ]);
  });

  it("drops duplicate phone numbers, ignoring formatting and the country code", () => {
    const contacts = collectContacts({
      business,
      site: { phoneLinks: ["+15125550100", "5125550199"], emailLinks: [], socials: [] },
    });
    expect(contacts.filter((c) => c.type === "phone").map((c) => c.value)).toEqual(["(512) 555-0100", "5125550199"]);
  });

  it("lowercases and deduplicates emails", () => {
    const contacts = collectContacts({
      business: { ...business, email: "Hello@A.com" },
      site: { phoneLinks: [], emailLinks: ["hello@a.com", "jobs@a.com"], socials: [] },
    });
    expect(contacts.filter((c) => c.type === "email")).toEqual([
      { type: "email", value: "hello@a.com", source: "listing", href: "mailto:hello@a.com" },
      { type: "email", value: "jobs@a.com", source: "website", href: "mailto:jobs@a.com" },
    ]);
  });

  it("keeps one profile per network, preferring the website's", () => {
    const contacts = collectContacts({
      business,
      site: { phoneLinks: [], emailLinks: [], socials: [{ type: "instagram", url: "https://instagram.com/a" }] },
      brand: {
        socials: [
          { type: "instagram", url: "https://instagram.com/other" },
          { type: "linkedin", url: "https://linkedin.com/company/a" },
          { type: "x", url: "javascript:alert(1)" },
        ],
      },
    });
    expect(contacts.filter((c) => c.type === "social").map((c) => [c.label, c.source])).toEqual([
      ["instagram", "website"],
      ["linkedin", "brand"],
    ]);
  });
});
