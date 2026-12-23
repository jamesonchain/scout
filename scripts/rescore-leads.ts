/**
 * Recomputes every lead's Opportunity Score with the current formula
 * (website, business strength and reach). Safe to run repeatedly: a lead
 * whose score is unchanged is not written.
 * Usage: pnpm leads:rescore   (DATABASE_URL=... pnpm leads:rescore for another database)
 */
import { isNull } from "drizzle-orm";
import { db } from "@/db";
import { leads } from "@/db/schema";
import { rescoreBusinessLeads } from "@/server/leads/rescore";

const BATCH = 200;

async function main() {
  const rows = await db.selectDistinct({ businessId: leads.businessId }).from(leads).where(isNull(leads.archivedAt));
  const ids = rows.map((r) => r.businessId);
  let scored = 0;
  for (let i = 0; i < ids.length; i += BATCH) {
    scored += (await rescoreBusinessLeads(ids.slice(i, i + BATCH))).size;
    console.log(`Rescored ${Math.min(i + BATCH, ids.length)} of ${ids.length} businesses`);
  }
  console.log(`Done: ${scored} leads have a score.`);
}

main().then(
  () => process.exit(0),
  (error) => {
    console.error(error);
    process.exit(1);
  },
);
