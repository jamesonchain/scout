import "server-only";
import { eq, inArray, sql } from "drizzle-orm";
import { db, type Database, type Transaction } from "@/db";
import { brandKits, businessContacts, businesses, leads, scans } from "@/db/schema";
import { contactsChecked } from "@/lib/contacts/freshness";
import { collectContacts, type SavedContact } from "@/lib/leads/contacts";
import { markWhatsApp } from "@/lib/leads/whatsapp";
import { type DirectContacts, directContacts, type ReachChannel, reachChannels, type ReachStatus, reachStatus } from "@/lib/leads/reach";

/** The business's saved contacts, as the lead page reads them. */
const savedContacts = sql<SavedContact[]>`(select coalesce(json_agg(json_build_object(
  'kind', ${businessContacts.kind}, 'value', ${businessContacts.value}, 'label', ${businessContacts.label},
  'source', ${businessContacts.source}, 'sourceUrl', ${businessContacts.sourceUrl},
  'confidence', ${businessContacts.confidence}, 'emailKind', ${businessContacts.emailKind})), '[]'::json)
  from ${businessContacts} where ${businessContacts.businessId} = ${businesses.id})`;

/** The contact links the latest scan read from the home page, without the rest of its signals. */
const siteLinks = sql<{ phoneLinks: string[] | null; emailLinks: string[] | null; socials: { type: string; url: string }[] | null } | null>`
  case when ${scans.signals} -> 'html' is null or jsonb_typeof(${scans.signals} -> 'html') <> 'object' then null
  else jsonb_build_object('phoneLinks', ${scans.signals} -> 'html' -> 'phoneLinks', 'emailLinks', ${scans.signals} -> 'html' -> 'emailLinks',
    'socials', ${scans.signals} -> 'html' -> 'socials') end`;

/**
 * Columns to select, under one key, for working out how to reach a lead's
 * business. The query must join businesses, the lead's latest scan (scans)
 * and the business's brand kit (brandKits), left joins for the last two.
 */
export const reachColumns = {
  phone: businesses.phone,
  email: businesses.email,
  address: businesses.address,
  website: businesses.website,
  socials: businesses.socials,
  countryCode: businesses.countryCode,
  enrichedAt: businesses.enrichedAt,
  saved: savedContacts,
  site: siteLinks,
  brandSocials: brandKits.socials,
};

type ReachInput = {
  phone: string | null;
  email: string | null;
  address: string | null;
  website: string | null;
  socials: { type: string; url: string }[] | null;
  countryCode: string | null;
  enrichedAt: Date | null;
  saved: SavedContact[];
  site: { phoneLinks: string[] | null; emailLinks: string[] | null; socials: { type: string; url: string }[] | null } | null;
  brandSocials: { type: string; url: string }[] | null;
};

/**
 * The same contacts, by the same rules, as the lead page, so the table, the
 * search results and the lead's badge always agree.
 */
export function reachOf(input: ReachInput): {
  reach: ReachChannel[];
  reachStatus: ReachStatus;
  hasSocial: boolean;
  direct: DirectContacts;
} {
  // Phones get their line type and WhatsApp level here, on the server, where libphonenumber's full metadata loads.
  const contacts = markWhatsApp(collectContacts({
    business: { phone: input.phone, email: input.email, address: input.address, website: input.website, socials: input.socials },
    site: input.site
      ? { phoneLinks: input.site.phoneLinks ?? [], emailLinks: input.site.emailLinks ?? [], socials: input.site.socials ?? [] }
      : null,
    brand: input.brandSocials ? { socials: input.brandSocials } : null,
    saved: input.saved,
  }), input.countryCode);
  const reach = reachChannels(contacts, input.countryCode);
  const direct = reach.some((c) => c === "email" || c === "phone" || c === "whatsapp");
  return {
    reach,
    reachStatus: reachStatus(reach, contactsChecked(input.enrichedAt, direct)),
    hasSocial: contacts.some((c) => c.type === "social"),
    direct: directContacts(contacts, input.countryCode),
  };
}

/**
 * Leads among these whose business Scout has looked up and found no way to
 * reach (status "none"). Such a lead never costs a credit.
 */
export async function unreachableLeadIds(leadIds: string[], executor: Database | Transaction = db): Promise<Set<string>> {
  if (leadIds.length === 0) return new Set();
  const rows = await executor
    .select({ id: leads.id, contact: reachColumns })
    .from(leads)
    .innerJoin(businesses, eq(businesses.id, leads.businessId))
    .leftJoin(scans, eq(scans.id, leads.latestScanId))
    .leftJoin(brandKits, eq(brandKits.businessId, businesses.id))
    .where(inArray(leads.id, leadIds));
  return new Set(rows.filter((r) => reachOf(r.contact).reachStatus === "none").map((r) => r.id));
}
