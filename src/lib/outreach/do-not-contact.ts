import { emailDomain, isEmailSyntax } from "@/lib/contacts/email";

export type DoNotContactKind = "email" | "domain" | "phone";
export type DoNotContactValue = { kind: DoNotContactKind; value: string };

const phoneDigits = (value: string) => value.replace(/\D/g, "");
/** The last 9 digits, so "+44 113 519 9605" and "0113 519 9605" are the same number. */
const phoneKey = (value: string) => phoneDigits(value).slice(-9);

/**
 * Reads what a user typed into the do not contact list: an email address, a
 * website or email domain, or a phone number. Returns it normalised, or null
 * when it is none of these.
 */
export function parseDoNotContact(input: string): DoNotContactValue | null {
  const text = input.trim();
  if (!text) return null;
  if (text.includes("@")) {
    const email = text.replace(/^mailto:/i, "").toLowerCase();
    return isEmailSyntax(email) ? { kind: "email", value: email } : null;
  }
  if (/^[+()\d\s.-]+$/.test(text)) {
    const digits = phoneDigits(text);
    return digits.length >= 7 && digits.length <= 15 ? { kind: "phone", value: digits } : null;
  }
  try {
    const host = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`).hostname.toLowerCase().replace(/^www\./, "");
    return /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(host) ? { kind: "domain", value: host } : null;
  } catch {
    return null;
  }
}

/**
 * The do not contact entry that blocks a lead, if any: one of its emails, an
 * email's domain, its website's domain (and subdomains), or one of its phone
 * or WhatsApp numbers.
 */
export function findBlock(
  entries: DoNotContactValue[],
  lead: { emails: string[]; phones: string[]; domain: string | null },
): DoNotContactValue | null {
  const emails = new Set(lead.emails.map((e) => e.toLowerCase()));
  const domains = [lead.domain, ...lead.emails.map(emailDomain)]
    .filter((d): d is string => Boolean(d))
    .map((d) => d.toLowerCase().replace(/^www\./, ""));
  const phones = new Set(lead.phones.map(phoneKey).filter((k) => k.length >= 7));
  return (
    entries.find((entry) => {
      if (entry.kind === "email") return emails.has(entry.value);
      if (entry.kind === "phone") return phones.has(phoneKey(entry.value));
      return domains.some((d) => d === entry.value || d.endsWith(`.${entry.value}`));
    }) ?? null
  );
}
