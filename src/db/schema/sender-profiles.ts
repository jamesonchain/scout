import { pgTable, text, uniqueIndex } from "drizzle-orm/pg-core";
import { id, timestamps } from "./_columns";
import { users } from "./users";
import { workspaces } from "./workspaces";

/**
 * How a teammate signs their outreach in one workspace: their name, their
 * role, studio and city, what they do, a portfolio link, a starting price
 * and a signature.
 * Templates fill these in. One per person per workspace, since each person
 * sends from their own email.
 */
export const senderProfiles = pgTable(
  "sender_profiles",
  {
    id: id("snd"),
    workspaceId: text()
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text(),
    /** What they are, after "a": e.g. "web designer". Messages introduce them with it. */
    role: text(),
    /** The business or studio they send as, e.g. "Northlight Studio". */
    studioName: text(),
    /** Where they work from, e.g. "Lagos": "a web designer here in Lagos". */
    city: text(),
    /** What they do, finishing "I …", e.g. "build simple, fast websites for local businesses". */
    service: text(),
    portfolioUrl: text(),
    /** Free text quoted as written, e.g. "from $900". */
    startingPrice: text(),
    /** Closing lines under their name, e.g. a phone number. */
    signature: text(),
    ...timestamps,
  },
  (t) => [uniqueIndex("sender_profiles_member_idx").on(t.workspaceId, t.userId)],
);

export type SenderProfileRow = typeof senderProfiles.$inferSelect;
