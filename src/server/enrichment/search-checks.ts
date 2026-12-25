import "server-only";
import * as Sentry from "@sentry/nextjs";
import { and, eq, isNull, lt, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { businessContacts, businesses, leads, searchResults } from "@/db/schema";
import { CONTACT_RULES_AT, NO_DIRECT_CONTACT_TTL_MS } from "@/lib/contacts/freshness";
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
  // An earlier search that found no email or phone counts as not looked at once it is stale.
  const staleBefore = new Date(Math.max(CONTACT_RULES_AT, Date.now() - NO_DIRECT_CONTACT_TTL_MS));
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
          or(isNull(businesses.enrichedAt), lt(businesses.enrichedAt, staleBefore)),
          isNull(businesses.phone),
          isNull(businesses.email),
          sql`not exists (select 1 from ${businessContacts} where ${businessContacts.businessId} = ${businesses.id}
            and ${businessContacts.kind} in ('email', 'phone', 'whatsapp'))`,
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
