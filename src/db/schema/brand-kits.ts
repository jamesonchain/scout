import { jsonb, pgTable, text } from "drizzle-orm/pg-core";
import { id, timestamps } from "./_columns";
import { businesses } from "./businesses";

export type BrandColor = {
  hex: string;
  name?: string;
  /** Where the color is used on the site, when known. */
  role?: "primary" | "background" | "text" | "accent";
};
export type BrandFont = { name: string; usage?: string };
export type BrandSocial = { type: string; url: string };

/** Brand data extracted for a business: logo, colors, fonts, socials. */
export const brandKits = pgTable("brand_kits", {
  id: id("brand"),
  businessId: text()
    .notNull()
    .unique()
    .references(() => businesses.id, { onDelete: "cascade" }),
  domain: text().notNull(),
  title: text(),
  description: text(),
  logoUrl: text(),
  iconUrl: text(),
  colors: jsonb().$type<BrandColor[]>().notNull().default([]),
  fonts: jsonb().$type<BrandFont[]>().notNull().default([]),
  socials: jsonb().$type<BrandSocial[]>().notNull().default([]),
  ...timestamps,
});

export type BrandKit = typeof brandKits.$inferSelect;
