import { pgEnum, pgTable, text, uniqueIndex } from "drizzle-orm/pg-core";
import { createdAt, id } from "./_columns";
import { users } from "./users";
import { workspaces } from "./workspaces";

/** An email address, a whole email or website domain, or a phone number. */
export const doNotContactKindEnum = pgEnum("do_not_contact_kind", ["email", "domain", "phone"]);

/**
 * People and businesses a workspace must not contact again, usually because
 * they asked. Outreach checks every recipient against it before offering to
 * send. Values are stored normalised: lowercase emails and domains, phone
 * digits only.
 */
export const doNotContact = pgTable(
  "do_not_contact",
  {
    id: id("dnc"),
    workspaceId: text()
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    kind: doNotContactKindEnum().notNull(),
    value: text().notNull(),
    reason: text(),
    createdById: text().references(() => users.id, { onDelete: "set null" }),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("do_not_contact_unique_idx").on(t.workspaceId, t.kind, t.value)],
);

export type DoNotContactEntry = typeof doNotContact.$inferSelect;
export type DoNotContactKind = (typeof doNotContactKindEnum.enumValues)[number];
