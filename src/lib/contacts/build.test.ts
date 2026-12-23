import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { buildContacts } from "./build";
import { extractPageContacts } from "./extract";

const page = (name: string, url: string) => ({
  url,
  contacts: extractPageContacts(readFileSync(join(__dirname, "__fixtures__", name), "utf8"), url),
});

describe("buildContacts", () => {
  const pages = [
    page("headrow-home.html", "https://www.headrowdental.com/"),
    page("headrow-contact.html", "https://www.headrowdental.com/contact"),
    page("headrow-team.html", "https://www.headrowdental.com/about/team"),
  ];

  it("merges a practice's pages and listing into one list, once each", () => {
    const contacts = buildContacts({
      siteDomain: "headrowdental.com",
      pages,
      listing: { name: "Google Maps", phone: "0113 519 9605", email: null, socials: [] },
      mx: new Map([["headrowdental.com", true]]),
    });
    expect(contacts.map((c) => [c.kind, c.value, c.confidence])).toEqual([
      ["email", "mail@headrowdental.com", "high"],
      ["phone", "+441135199605", "high"],
      ["person", "Dr Aman Bharti", "medium"],
      ["person", "Mikael Rashid", "medium"],
    ]);
    const email = contacts.find((c) => c.kind === "email")!;
    expect(email).toMatchObject({ emailKind: "role", mxValid: true, source: "website", sourceUrl: "https://www.headrowdental.com/" });
  });

  it("keeps listing contacts for a business with no website", () => {
    const contacts = buildContacts({
      siteDomain: null,
      pages: [],
      listing: {
        name: "OpenStreetMap",
        phone: "+234 801 234 5678",
        email: "bloomsalon@gmail.com",
        socials: [{ type: "instagram", url: "https://instagram.com/bloomsalonlagos" }, { type: "facebook", url: "https://facebook.com/sharer.php" }],
      },
      mx: new Map([["gmail.com", true]]),
    });
    expect(contacts.map((c) => [c.kind, c.source, c.confidence])).toEqual([
      ["email", "listing", "medium"],
      ["phone", "listing", "high"],
      ["social", "listing", "medium"],
    ]);
  });

  it("drops malformed emails and marks ones whose domain takes no mail", () => {
    const contacts = buildContacts({
      siteDomain: "acme.com",
      pages: [
        {
          url: "https://acme.com/",
          contacts: {
            emails: [{ value: "jo@acme.com", how: "mailto" }, { value: "x..y@acme.com", how: "text" }],
            phones: [],
            whatsapp: [],
            socials: [],
            contactForm: false,
            people: [],
            candidates: [],
          },
        },
      ],
      listing: null,
      mx: new Map([["acme.com", false]]),
    });
    expect(contacts).toHaveLength(1);
    expect(contacts[0]).toMatchObject({ value: "jo@acme.com", confidence: "low", mxValid: false, emailKind: "named" });
  });
});
