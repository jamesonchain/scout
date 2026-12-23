import { jsonb, pgTable, text } from "drizzle-orm/pg-core";
import { timestamps } from "./_columns";
import { users } from "./users";

/** Each user's overview widgets, in order with their sizes. Missing means the default layout. */
export const dashboardLayouts = pgTable("dashboard_layouts", {
  userId: text()
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  /** DashboardLayout, read through parseLayout. */
  widgets: jsonb().$type<unknown>().notNull(),
  ...timestamps,
});

export type DashboardLayoutRow = typeof dashboardLayouts.$inferSelect;
