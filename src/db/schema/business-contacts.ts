import { boolean, index, pgEnum, pgTable, text, uniqueIndex } from "drizzle-orm/pg-core";
import { id, timestamps } from "./_columns";
import { businesses } from "./businesses";

export const contactKindEnum = pgEnum("contact_kind", ["email", "phone", "whatsapp", "form", "social", "person"]);

/** Where a contact was found: on the business's own website, or in a public listing. */
export const contactSourceEnum = pgEnum("contact_source", ["website", "listing"]);

export const contactConfidenceEnum = pgEnum("contact_confidence", ["high", "medium", "low"]);

/**
 * Public business contacts found for a business, shared by every workspace
 * like the businesses cache and refreshed after 14 days. Only what the
 * business publishes on its own website or in a public listing: never
 * personal details from elsewhere, never anything behind a login.
 */
export const businessContacts = pgTable(
  "business_contacts",
  {
    id: id("ctc"),
    businessId: text()
      .notNull()
      .references(() => businesses.id, { onDelete: "cascade" }),
    kind: contactKindEnum().notNull(),
    /**
     * The contact itself: a lowercase email, a phone in international
     * form where known, a profile or form URL, or a person's name.
     */
    value: text().notNull(),
    /** Social network ("instagram"), a person's role ("Owner"), or a form's name. */
    label: text(),
    source: contactSourceEnum().notNull(),
    /** The page it was on, or the listing's name, e.g. "OpenStreetMap". */
    sourceUrl: text(),
    confidence: contactConfidenceEnum().notNull(),
    /** For emails: "role" for shared inboxes like info@, "named" for a person's. */
    emailKind: text().$type<"role" | "named">(),
    /** For emails: whether the domain accepts mail (has MX records). Null when not checked. */
    mxValid: boolean(),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("business_contacts_unique_idx").on(t.businessId, t.kind, t.value),
    index("business_contacts_business_idx").on(t.businessId),
  ],
);

export type BusinessContact = typeof businessContacts.$inferSelect;
export type NewBusinessContact = typeof businessContacts.$inferInsert;
export type ContactKind = (typeof contactKindEnum.enumValues)[number];
export type ContactConfidence = (typeof contactConfidenceEnum.enumValues)[number];
