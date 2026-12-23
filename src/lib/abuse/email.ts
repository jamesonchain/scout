import { DISPOSABLE_EMAIL_DOMAINS } from "@/config/disposable-domains";

/** Providers that ignore dots in the local part, so j.a.n.e and jane are one inbox. */
const DOTLESS_DOMAINS = new Set(["gmail.com", "googlemail.com"]);

/** The lowercase domain of an address, or "" when there is none. */
export function emailDomain(email: string): string {
  const at = email.lastIndexOf("@");
  return at === -1 ? "" : email.slice(at + 1).trim().toLowerCase();
}

/** True for throwaway inboxes, including their subdomains. */
export function isDisposableEmail(email: string): boolean {
  const domain = emailDomain(email);
  if (!domain) return false;
  const parts = domain.split(".");
  for (let i = 0; i < parts.length - 1; i++) {
    if (DISPOSABLE_EMAIL_DOMAINS.has(parts.slice(i).join("."))) return true;
  }
  return false;
}

/**
 * The inbox an address really delivers to, for "one free trial per person":
 * lowercase, without a +tag, and for Gmail without dots and with
 * googlemail.com folded into gmail.com.
 */
export function normalizeEmail(email: string): string {
  const clean = email.trim().toLowerCase();
  const at = clean.lastIndexOf("@");
  if (at === -1) return clean;
  let local = clean.slice(0, at).split("+")[0]!;
  let domain = clean.slice(at + 1);
  if (DOTLESS_DOMAINS.has(domain)) {
    local = local.replace(/\./g, "");
    domain = "gmail.com";
  }
  return `${local}@${domain}`;
}
