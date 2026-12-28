import {
  doublePrecision,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  real,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import type { BBox } from "@/lib/geo";
import { id, timestamps } from "./_columns";
import { users } from "./users";
import { workspaces } from "./workspaces";

export const jobStatusEnum = pgEnum("job_status", [
  "queued",
  "running",
  "completed",
  "failed",
]);

/** A discovery run: niche + location + radius, executed as a background job. */
export const searches = pgTable(
  "searches",
  {
    id: id("srch"),
    workspaceId: text()
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    createdById: text().references(() => users.id, { onDelete: "set null" }),
    niche: text().notNull(),
    location: text().notNull(),
    radiusKm: integer().notNull(),
    latitude: doublePrecision(),
    longitude: doublePrecision(),
    /** ISO 3166-1 alpha-2 of the place searched, e.g. "NG". */
    countryCode: text(),
    /**
     * The city the search runs on (a GeoNames id in cities), picked from the
     * suggestions or matched to what was typed. Null when the place was
     * geocoded instead, for a region or country.
     */
    placeId: integer(),
    /** What was typed when Scout chose the city itself, so the search can say which place it used. */
    locationInput: text(),
    /** The box being searched: the circle's box, or the whole place for radius 0. */
    area: jsonb().$type<BBox>(),
    status: jobStatusEnum().notNull().default("queued"),
    /** 0–100, streamed to the UI while the job runs. */
    progress: integer().notNull().default(0),
    progressMessage: text(),
    resultCount: integer().notNull().default(0),
    /** Tile size in km, fixed when the search first runs so every page uses the same grid. */
    tileKm: real(),
    tilesTotal: integer(),
    /** Tiles searched so far, nearest first. "Load more" carries on from here. */
    tilesDone: integer().notNull().default(0),
    /** Per-source counts, e.g. { context_dev: 18, osm: 7 }. */
    sourceCounts: jsonb().$type<Record<string, number>>(),
    error: text(),
    startedAt: timestamp({ withTimezone: true }),
    completedAt: timestamp({ withTimezone: true }),
    ...timestamps,
  },
  (t) => [index("searches_workspace_created_idx").on(t.workspaceId, t.createdAt)],
);

export type Search = typeof searches.$inferSelect;
export type JobStatus = (typeof jobStatusEnum.enumValues)[number];
