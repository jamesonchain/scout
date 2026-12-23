import { type Confidence, contactConfidence } from "./confidence";
import { emailDomain, emailKind, FREE_MAIL_DOMAINS, isEmailSyntax, isOnDomain } from "./email";
import type { PageContacts } from "./extract";
import { socialProfile } from "./socials";

export type ContactKind = "email" | "phone" | "whatsapp" | "form" | "social" | "person";

/** One contact ready to save for a business. */
export type ContactDraft = {
  kind: ContactKind;
  value: string;
  label: string | null;
  source: "website" | "listing";
  /** The page it was on, or the listing's name. */
  sourceUrl: string | null;
  confidence: Confidence;
  emailKind: "role" | "named" | null;
  mxValid: boolean | null;
};

export type ListingContacts = {
  /** "Google Maps", "OpenStreetMap" and so on. */
  name: string;
  phone: string | null;
  email: string | null;
  socials: { type: string; url: string }[];
};

const RANK: Record<Confidence, number> = { high: 3, medium: 2, low: 1 };
const phoneKey = (value: string) => value.replace(/\D/g, "").slice(-9);

/**
 * Merges what the business's pages and its listing say into one list of
 * contacts, each with a source and a confidence. Emails must pass the syntax
 * check; their MX answers come from `mx` by domain. A contact found twice
 * keeps its most confident sighting. Pure.
 */
export function buildContacts({
  siteDomain,
  pages,
  listing,
  mx,
}: {
  siteDomain: string | null;
  pages: { url: string; contacts: PageContacts }[];
  listing: ListingContacts | null;
  mx: Map<string, boolean | null>;
}): ContactDraft[] {
  const out = new Map<string, ContactDraft>();
  const add = (draft: ContactDraft) => {
    const key = `${draft.kind}:${draft.kind === "phone" || draft.kind === "whatsapp" ? phoneKey(draft.value) : draft.value.toLowerCase()}`;
    const existing = out.get(key);
    if (!existing || RANK[draft.confidence] > RANK[existing.confidence]) out.set(key, draft);
  };
  const plain = { label: null, emailKind: null, mxValid: null };

  const addEmail = (raw: string, source: "website" | "listing", sourceUrl: string | null, how?: "mailto" | "text") => {
    const value = raw.trim().toLowerCase();
    if (!isEmailSyntax(value)) return;
    const domain = emailDomain(value);
    const mxValid = mx.get(domain) ?? null;
    const confidence = contactConfidence({
      kind: "email",
      source,
      how,
      onDomain: isOnDomain(value, siteDomain),
      freeMail: FREE_MAIL_DOMAINS.has(domain),
      mxValid,
    });
    add({ kind: "email", value, label: null, source, sourceUrl, confidence, emailKind: emailKind(value), mxValid });
  };

  for (const { url, contacts } of pages) {
    for (const email of contacts.emails) addEmail(email.value, "website", url, email.how);
    for (const phone of contacts.phones) {
      add({ ...plain, kind: "phone", value: phone, source: "website", sourceUrl: url, confidence: "high" });
    }
    for (const number of contacts.whatsapp) {
      add({ ...plain, kind: "whatsapp", value: number, source: "website", sourceUrl: url, confidence: "high" });
    }
    for (const social of contacts.socials) {
      add({ ...plain, kind: "social", value: social.url, label: social.type, source: "website", sourceUrl: url, confidence: "high" });
    }
    if (contacts.contactForm) {
      add({ ...plain, kind: "form", value: url, source: "website", sourceUrl: url, confidence: "high" });
    }
    for (const person of contacts.people) {
      add({ ...plain, kind: "person", value: person.name, label: person.role, source: "website", sourceUrl: url, confidence: "medium" });
    }
  }

  if (listing) {
    if (listing.email) addEmail(listing.email, "listing", listing.name);
    if (listing.phone) {
      add({ ...plain, kind: "phone", value: listing.phone, source: "listing", sourceUrl: listing.name, confidence: "high" });
    }
    for (const social of listing.socials) {
      const profile = socialProfile(social.url);
      if (!profile) continue;
      add({ ...plain, kind: "social", value: profile.url, label: profile.type, source: "listing", sourceUrl: listing.name, confidence: "medium" });
    }
  }

  return [...out.values()];
}
