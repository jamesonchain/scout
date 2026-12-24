import "server-only";
import * as Sentry from "@sentry/nextjs";
import { and, eq, isNotNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { brandKits, businesses, leads } from "@/db/schema";
import { needsBrandKit } from "@/lib/brand/freshness";
import { looksLikePrivateEmail } from "@/lib/contacts/private";
import { isOfflineE2e } from "@/lib/offline-e2e";
import { fixtureScanServices } from "@/server/e2e/fixture-services";
import { rescoreBusinessLeads } from "@/server/leads/rescore";
import { getContextDev, recordContextDevCost } from "@/server/providers/context-dev";
import { lookupBrand } from "@/server/scan/providers/context-dev";

export type BrandKitLoad = "loaded" | "fresh" | "no_website" | "not_found" | "unavailable" | "failed";

/**
 * Looks up a lead's brand kit (logo, colors, fonts, socials) the first time
 * its page opens, instead of during every scan, so bulk scans never pay for
 * kits nobody looks at. Saves an empty kit when the brand API knows
 * nothing, so the next visit doesn't pay again. Like a scan, it fills
 * contact details the listing was missing and rescores the business's leads.
 */
export async function loadBrandKit(input: { workspaceId: string; leadId: string }): Promise<BrandKitLoad> {
  const [row] = await db
    .select({ businessId: businesses.id, name: businesses.name, domain: businesses.domain, kitUpdatedAt: brandKits.updatedAt })
    .from(leads)
    .innerJoin(businesses, eq(businesses.id, leads.businessId))
    .leftJoin(brandKits, eq(brandKits.businessId, businesses.id))
    .where(and(eq(leads.id, input.leadId), eq(leads.workspaceId, input.workspaceId), isNotNull(businesses.website)))
    .limit(1);
  if (!row?.domain) return "no_website";
  if (!needsBrandKit({ hasWebsite: true, kitUpdatedAt: row.kitUpdatedAt })) return "fresh";

  const client = isOfflineE2e() ? (await fixtureScanServices()).contextDev : getContextDev();
  if (!client) return "unavailable";

  let result: Awaited<ReturnType<typeof lookupBrand>>;
  try {
    result = await lookupBrand(client, row.domain);
  } catch (error) {
    Sentry.captureException(error, { level: "warning", tags: { area: "brand-kit", leadId: input.leadId } });
    return "failed";
  }
  await recordContextDevCost({
    operation: "brand_kit",
    credits: result.credits,
    workspaceId: input.workspaceId,
    referenceType: "lead",
    referenceId: input.leadId,
  });

  const brand = result.brand;
  const kit = {
    domain: row.domain,
    title: brand?.name ?? null,
    description: brand?.description ?? null,
    logoUrl: brand?.logoUrl ?? null,
    iconUrl: brand?.iconUrl ?? null,
    colors: brand?.colors ?? [],
    fonts: brand?.fonts ?? [],
    socials: brand?.socials ?? [],
  };
  await db.transaction(async (tx) => {
    await tx
      .insert(brandKits)
      .values({ businessId: row.businessId, ...kit })
      .onConflictDoUpdate({ target: brandKits.businessId, set: { ...kit, updatedAt: new Date() } });
    // The brand API is not the business's own site or listing: drop an
    // address that looks like a private person's rather than the business's.
    const email = brand?.email && !looksLikePrivateEmail(brand.email, row.name) ? brand.email : null;
    if (brand && (brand.phone || email || brand.address)) {
      // Fill what the listing did not have; never overwrite what is there.
      await tx
        .update(businesses)
        .set({
          phone: sql`coalesce(${businesses.phone}, ${brand.phone})`,
          email: sql`coalesce(${businesses.email}, ${email})`,
          address: sql`coalesce(${businesses.address}, ${brand.address})`,
        })
        .where(eq(businesses.id, row.businessId));
      await rescoreBusinessLeads([row.businessId], tx);
    }
  });
  return brand ? "loaded" : "not_found";
}
