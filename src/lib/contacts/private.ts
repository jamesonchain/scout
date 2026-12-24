import { emailDomain, emailKind, FREE_MAIL_DOMAINS } from "./email";

/** Words in business names too common to tie an address to one business. */
const GENERIC = new Set(["the", "and", "ltd", "llc", "inc", "plc", "limited", "company", "group", "services", "service"]);

function nameTokens(businessName: string): string[] {
  return businessName
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/['’]/g, "")
    .split(/[^a-z0-9]+/)
    .filter((word) => word.length >= 3 && !GENERIC.has(word));
}

/**
 * True when an address looks like a private person's rather than the
 * business's: on a personal mailbox provider (Gmail and the like), not a
 * shared inbox (info@), and with nothing of the business's name in it.
 * "joesplumbing@gmail.com" for Joe's Plumbing is the business's;
 * "jsmith1982@gmail.com" is not. Only used for details Scout learned
 * somewhere other than the business's own site or listing: what a business
 * publishes itself is always shown.
 */
export function looksLikePrivateEmail(email: string, businessName: string): boolean {
  const value = email.trim().toLowerCase();
  if (!FREE_MAIL_DOMAINS.has(emailDomain(value))) return false;
  if (emailKind(value) === "role") return false;
  const local = value.slice(0, value.lastIndexOf("@")).replace(/[^a-z0-9]/g, "");
  return !nameTokens(businessName).some((word) => local.includes(word));
}

/** A social profile of a person rather than a business page: LinkedIn's /in/ profiles. */
export function isPersonalProfile(url: string): boolean {
  try {
    const { hostname, pathname } = new URL(url);
    return /(^|\.)linkedin\.com$/i.test(hostname) && /^\/in\//i.test(pathname);
  } catch {
    return false;
  }
}
