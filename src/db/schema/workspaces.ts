import { boolean, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { id, timestamps } from "./_columns";
import { plans } from "./plans";
import { users } from "./users";

export const workspaces = pgTable("workspaces", {
  id: id("ws"),
  name: text().notNull(),
  slug: text().notNull().unique(),
  ownerId: text()
    .notNull()
    .references(() => users.id, { onDelete: "restrict" }),
  /** Current paid plan; null while on the free trial. */
  planId: text().references(() => plans.id),
  /** Set for subscription plans; credits renew until this date. */
  planRenewsAt: timestamp({ withTimezone: true }),
  /** The workspace's customer id at the payment provider, set by the first paid order. */
  billingCustomerId: text(),
  /** The current Pro subscription at the payment provider, if any. */
  subscriptionId: text(),
  /** The plan the subscription is for; webhooks can deliver it before its first order. */
  subscriptionPlanId: text().references(() => plans.id),
  /** The provider's subscription status, e.g. active, past_due or canceled. */
  subscriptionStatus: text(),
  /** True when the subscription ends at planRenewsAt instead of renewing. */
  subscriptionCancelAtPeriodEnd: boolean().notNull().default(false),

  // Onboarding answers
  serviceType: text(),
  niche: text(),
  city: text(),

  // Report call to action and white label settings
  ctaName: text(),
  ctaPhotoUrl: text(),
  bookingUrl: text(),
  logoUrl: text(),
  brandColor: text(),
  whiteLabel: boolean().notNull().default(false),

  // Outreach: what the sender charges, and the business details every email must carry
  /** Free text such as "$800 to $2,000"; the pitch quotes it as written. */
  priceRange: text(),
  /** The sender's business postal address for the email footer (CAN-SPAM asks for one). */
  senderAddress: text(),

  ...timestamps,
});

export type Workspace = typeof workspaces.$inferSelect;
export type NewWorkspace = typeof workspaces.$inferInsert;
