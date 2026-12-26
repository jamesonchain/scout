import "server-only";
import * as Sentry from "@sentry/nextjs";
import { and, eq, isNull, lt, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { businessContacts, businesses, leads, searchResults } from "@/db/schema";
import { CONTACT_RULES_AT, NO_DIRECT_CONTACT_TTL_MS } from "@/lib/contacts/freshness";
import { chainBrand } from "@/lib/leads/chains";
import { capForDev } from "@/config/dev-cap";
import type { StepRunner } from "@/server/discovery/pipeline";
import { checkBusinessContacts } from "./from-scan";

/**
 * Businesses per search page whose contacts Scout looks up right away, at
 * its own cost: up to 2 Context.dev credits each, and a free read of the
 * business's own site first when it has one. The rest are looked up
 * when someone opens the lead, so a search can never run up a large bill.
 */
export const CONTACT_CHECKS_PER_SEARCH = 25;

/**
 * After a search saves its results, runs the contact waterfall for the
 * businesses whose listing has no email or phone, with or without a
 * website or social page, so most leads show a phone or email before anyone
 * opens them and "Has a way to reach them" is right. Each business's steps
 * are named for it, so a retry pays for nothing twice. Chain and franchise
 * branches are skipped: they are hidden by default and not worth paying for.
 * Never fails the search.
 */
export async function checkSearchContacts(searchId: string, workspaceId: string, step: StepRunner): Promise<number> {
  // An earlier search that found no email or phone counts as not looked at once it is stale.
  const staleBefore = new Date(Math.max(CONTACT_RULES_AT, Date.now() - NO_DIRECT_CONTACT_TTL_MS));
  const picked = await step("contacts-pick", () =>
    db
      .select({
        businessId: businesses.id,
        leadId: leads.id,
        name: businesses.name,
        domain: businesses.domain,
        city: businesses.city,
        brand: sql<string | null>`${businesses.raw} ->> 'brand'`,
      })
      .from(searchResults)
      .innerJoin(leads, eq(leads.id, searchResults.leadId))
      .innerJoin(businesses, eq(businesses.id, leads.businessId))
      .where(
        and(
          eq(searchResults.searchId, searchId),
          or(isNull(businesses.enrichedAt), lt(businesses.enrichedAt, staleBefore)),
          isNull(businesses.phone),
          isNull(businesses.email),
          sql`not exists (select 1 from ${businessContacts} where ${businessContacts.businessId} = ${businesses.id}
            and ${businessContacts.kind} in ('email', 'phone', 'whatsapp'))`,
        ),
      )
      .orderBy(searchResults.rank)
      // Room for the chains left out below.
      .limit(CONTACT_CHECKS_PER_SEARCH * 4)
      .then((rows) =>
        rows
          .filter((row) => chainBrand(row) === null)
          .slice(0, capForDev(CONTACT_CHECKS_PER_SEARCH))
          .map(({ businessId, leadId }) => ({ businessId, leadId })),
      ),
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
