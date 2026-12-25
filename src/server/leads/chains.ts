import "server-only";
import { eq, inArray, sql } from "drizzle-orm";
import { db, type Database, type Transaction } from "@/db";
import { businesses, leads } from "@/db/schema";
import { chainBrand } from "@/lib/leads/chains";

/** The leads among these that are branches of a chain or franchise. */
export async function chainLeadIds(leadIds: string[], executor: Database | Transaction = db): Promise<Set<string>> {
  if (leadIds.length === 0) return new Set();
  const rows = await executor
    .select({
      id: leads.id,
      name: businesses.name,
      domain: businesses.domain,
      city: businesses.city,
      brand: sql<string | null>`${businesses.raw} ->> 'brand'`,
    })
    .from(leads)
    .innerJoin(businesses, eq(businesses.id, leads.businessId))
    .where(inArray(leads.id, leadIds));
  return new Set(rows.filter((r) => chainBrand(r) !== null).map((r) => r.id));
}

