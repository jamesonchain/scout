import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { extractPageContacts } from "./extract";

/** Real public pages, recorded once with a plain fetch; tests never go online. */
const page = (name: string) => readFileSync(join(__dirname, "__fixtures__", name), "utf8");

describe("extractPageContacts on recorded pages", () => {
  it("finds a practice's email, phone and the pages worth reading next", () => {
    const home = extractPageContacts(page("headrow-home.html"), "https://www.headrowdental.com/");
    expect(home.emails).toEqual([{ value: "mail@headrowdental.com", how: "mailto" }]);
    expect(home.phones).toEqual(["+441135199605"]);
    expect(home.candidates.slice(0, 2)).toEqual([
      "https://www.headrowdental.com/contact",
      "https://www.headrowdental.com/about/team",
    ]);
  });

  it("never glues neighbouring text onto an email", () => {
    const contact = extractPageContacts(page("headrow-contact.html"), "https://www.headrowdental.com/contact");
    expect(contact.emails.map((e) => e.value)).toEqual(["mail@headrowdental.com"]);
  });

  it("names the owner and manager on a team page, and nobody else", () => {
    const team = extractPageContacts(page("headrow-team.html"), "https://www.headrowdental.com/about/team");
    expect(team.people).toEqual([
      { name: "Dr Aman Bharti", role: "Principal Dentist" },
      { name: "Mikael Rashid", role: "Practice Manager" },
    ]);
  });

  it("keeps the business's own social profiles and skips legal pages", () => {
    const about = extractPageContacts(page("austincosmetic-about.html"), "https://austincosmetic.com/about-dr-patel/");
    expect(about.socials.map((s) => s.type).sort()).toEqual(["facebook", "instagram", "linkedin", "tiktok", "youtube"]);
    expect(about.candidates).toEqual([]);
  });
});

describe("extractPageContacts on edge cases", () => {
  const html = `<html><body>
    <p>Write to bookings [at] bloomsalon [dot] co.uk or see logo@2x.png</p>
    <a href="https://wa.me/2348012345678?text=Hi">WhatsApp us</a>
    <a href="tel:111">NHS 111</a>
    <a href="https://www.facebook.com/sharer/sharer.php?u=x">Share</a>
    <form><input name="name"><input type="email" name="email"><textarea name="message"></textarea></form>
    <p>Owner: Ada Obi</p>
    <script>var x = "tracker@sentry.io";</script>
  </body></html>`;
  const found = extractPageContacts(html, "https://bloomsalon.co.uk/contact");

  it("reads obfuscated emails and drops asset names and vendors", () => {
    expect(found.emails).toEqual([{ value: "bookings@bloomsalon.co.uk", how: "text" }]);
  });

  it("finds WhatsApp numbers and ignores short service numbers", () => {
    expect(found.whatsapp).toEqual(["2348012345678"]);
    expect(found.phones).toEqual([]);
  });

  it("spots a contact form but not share buttons", () => {
    expect(found.contactForm).toBe(true);
    expect(found.socials).toEqual([]);
  });

  it("reads an inline owner line", () => {
    expect(found.people).toEqual([{ name: "Ada Obi", role: "Owner" }]);
  });

  it("does not treat a newsletter signup as a contact form", () => {
    const newsletter = extractPageContacts('<form><input type="email" name="email"><button>Join</button></form>', "https://x.com/");
    expect(newsletter.contactForm).toBe(false);
  });
});
