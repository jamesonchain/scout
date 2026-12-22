import {
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import { id, timestamps } from "./_columns";
import { deals } from "./deals";
import { leads } from "./leads";
import { users } from "./users";
import { workspaces } from "./workspaces";

export const proposalStatusEnum = pgEnum("proposal_status", [
  "draft",
  "sent",
  "viewed",
  "accepted",
  "declined",
  "expired",
]);

export type ProposalScopeItem = {
  title: string;
  description?: string;
  priceCents: number;
};

/** A priced proposal with a public accept page at /p/[slug]. */
export const proposals = pgTable(
  "proposals",
  {
    id: id("prop"),
    workspaceId: text()
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    dealId: text()
      .notNull()
      .references(() => deals.id, { onDelete: "cascade" }),
    leadId: text()
      .notNull()
      .references(() => leads.id, { onDelete: "cascade" }),
    createdById: text().references(() => users.id, { onDelete: "set null" }),
    slug: text().notNull().unique(),
    title: text().notNull(),
    summary: text(),
    scopeItems: jsonb().$type<ProposalScopeItem[]>().notNull().default([]),
    totalCents: integer().notNull().default(0),
    currency: text().notNull().default("usd"),
    timeline: text(),
    terms: text(),
    /** Days the proposal stays open once sent; sets expiresAt when sent. */
    validDays: integer().notNull().default(14),
    status: proposalStatusEnum().notNull().default("draft"),
    sentAt: timestamp({ withTimezone: true }),
    viewedAt: timestamp({ withTimezone: true }),
    acceptedAt: timestamp({ withTimezone: true }),
    acceptedByName: text(),
    acceptedByEmail: text(),
    declinedAt: timestamp({ withTimezone: true }),
    expiresAt: timestamp({ withTimezone: true }),
    ...timestamps,
  },
  (t) => [index("proposals_deal_idx").on(t.dealId)],
);

export type Proposal = typeof proposals.$inferSelect;
