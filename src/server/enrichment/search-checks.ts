import "server-only";
import * as Sentry from "@sentry/nextjs";
import { and, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { businesses, leads, searchResults } from "@/db/schema";
import { capForDev } from "@/config/dev-cap";
import type { StepRunner } from "@/server/discovery/pipeline";
import { checkBusinessContacts } from "./from-scan";

/**
 * Businesses per search page whose contacts Scout looks up right away, at
 * its own cost: up to 3 Context.dev credits each. The rest are looked up
 * when someone opens the lead, so a search can never run up a large bill.
 */
export const CONTACT_CHECKS_PER_SEARCH = 25;

/**
 * After a search saves its results, runs the contact waterfall for new
 * businesses that have no website and nothing to reach them by on their
 * listing, so "Has a way to reach them" is right before anyone opens them.
 * Businesses with a website are looked up when they are scanned. Each
 * business's steps are named for it, so a retry pays for nothing twice.
 * Never fails the search.
 */
export async function checkSearchContacts(searchId: string, workspaceId: string, step: StepRunner): Promise<number> {
  const picked = await step("contacts-pick", () =>
    db
      .select({ businessId: businesses.id, leadId: leads.id })
      .from(searchResults)
      .innerJoin(leads, eq(leads.id, searchResults.leadId))
      .innerJoin(businesses, eq(businesses.id, leads.businessId))
      .where(
        and(
          eq(searchResults.searchId, searchId),
          isNull(businesses.website),
          isNull(businesses.enrichedAt),
          isNull(businesses.phone),
          isNull(businesses.email),
          sql`coalesce(jsonb_array_length(${businesses.socials}), 0) = 0`,
        ),
      )
      .orderBy(searchResults.rank)
      .limit(capForDev(CONTACT_CHECKS_PER_SEARCH)),
  );
  let checked = 0;
  for (const { businessId, leadId } of picked) {
    try {
      const own: StepRunner = (id, fn) => step(`${id}-${businessId}`, fn);
      if (await checkBusinessContacts(businessId, own, { workspaceId, leadId })) checked++;
    } catch (error) {
      Sentry.captureException(error, { level: "warning", tags: { area: "enrichment", searchId } });
    }
  }
  return checked;
}
