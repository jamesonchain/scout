/** Shared inboxes rather than a person: worth emailing, but say so. */
export const ROLE_LOCAL_PARTS = new Set([
  "info", "hello", "hi", "contact", "contactus", "enquiries", "enquiry", "inquiries", "inquiry", "office", "admin",
  "mail", "email", "sales", "support", "help", "bookings", "booking", "appointments", "reception", "frontdesk",
  "team", "service", "services", "customerservice", "care", "general", "accounts", "billing", "marketing", "studio",
  "shop", "store", "orders", "jobs", "careers", "hr", "press", "media", "reservations", "events", "clinic",
]);

/** Personal mailbox providers; a business using one is real, but the address is not on its own domain. */
export const FREE_MAIL_DOMAINS = new Set([
  "gmail.com", "googlemail.com", "yahoo.com", "yahoo.co.uk", "ymail.com", "hotmail.com", "hotmail.co.uk", "outlook.com",
  "live.com", "msn.com", "icloud.com", "me.com", "aol.com", "proton.me", "protonmail.com", "gmx.com", "gmx.de",
  "btinternet.com", "mail.com", "zoho.com", "yandex.com",
]);

const LOCAL = /^[a-z0-9](?:[a-z0-9._%+-]{0,62}[a-z0-9])?$/i;
const LABEL = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i;

/** A practical syntax check: one @, a sensible local part, a domain with a real looking TLD. */
export function isEmailSyntax(value: string): boolean {
  const email = value.trim();
  if (email.length > 254) return false;
  const at = email.lastIndexOf("@");
  if (at <= 0 || email.indexOf("@") !== at) return false;
  const local = email.slice(0, at);
  const labels = email.slice(at + 1).split(".");
  if (!LOCAL.test(local) || local.includes("..")) return false;
  if (labels.length < 2 || !labels.every((label) => LABEL.test(label))) return false;
  return /^[a-z]{2,24}$/i.test(labels.at(-1)!);
}

export function emailDomain(email: string): string {
  return email.slice(email.lastIndexOf("@") + 1).toLowerCase();
}

/** "role" for shared inboxes like info@ or hello@, "named" for a person's address. */
export function emailKind(email: string): "role" | "named" {
  const local = email.slice(0, email.lastIndexOf("@")).toLowerCase().replace(/[._-]/g, "");
  return ROLE_LOCAL_PARTS.has(local) ? "role" : "named";
}

/** True when the address is on the business's own domain (or a subdomain of it). */
export function isOnDomain(email: string, siteDomain: string | null): boolean {
  if (!siteDomain) return false;
  const domain = emailDomain(email);
  const site = siteDomain.toLowerCase().replace(/^www\./, "");
  return domain === site || domain.endsWith(`.${site}`);
}
