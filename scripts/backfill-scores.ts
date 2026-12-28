/**
 * One time: brings the two stored scores in line with website health, the
 * one number every surface now shows. A scan's stored Opportunity Score
 * (its website need) is recomputed from its stored category bars with
 * websiteHealth and websiteNeed, then every lead's Opportunity Score is
 * recomputed from that (website, business and reach). Health itself is never
 * stored: the lead page, reports and PDFs compute it from the bars when they
 * render, so old reports show the right number without this script.
 * Prints what it would change unless run with --apply. Safe to run again:
 * a score that already matches is not written.
 * Usage: pnpm scores:backfill [--apply]   (DATABASE_URL=... for another database)
 */
import { eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { leads, scans } from "@/db/schema";
import { websiteHealth, websiteNeed } from "@/lib/scores/website-health";
import { rescoreBusinessLeads } from "@/server/leads/rescore";

const BATCH = 200;

async function main() {
  const apply = process.argv.includes("--apply");

  const completed = await db
    .select({ id: scans.id, domain: scans.domain, stored: scans.opportunityScore, categoryScores: scans.categoryScores })
    .from(scans)
    .where(eq(scans.status, "completed"));
  const scanChanges = completed.flatMap((scan) => {
    const health = websiteHealth(scan.categoryScores);
    if (health === null) return [];
    const need = websiteNeed(health);
    return need === scan.stored ? [] : [{ ...scan, health, need }];
  });
  console.log(`Completed scans: ${completed.length}. Stored website need differs from website health: ${scanChanges.length}.`);
  for (const change of scanChanges.slice(0, 20)) {
    console.log(`  ${change.domain}: health ${change.health}, stored need ${change.stored ?? "none"} → ${change.need}`);
  }
  if (apply) {
    for (const change of scanChanges) await db.update(scans).set({ opportunityScore: change.need }).where(eq(scans.id, change.id));
  }

  // Leads read health from the bars directly, so their check is right even before the scans are written.
  const rows = await db.selectDistinct({ businessId: leads.businessId }).from(leads).where(isNull(leads.archivedAt));
  const ids = rows.map((r) => r.businessId);
  const leadChanges: { leadId: string; from: number | null; to: number }[] = [];
  for (let i = 0; i < ids.length; i += BATCH) {
    await rescoreBusinessLeads(ids.slice(i, i + BATCH), db, { write: apply, onChange: (change) => leadChanges.push(change) });
  }
  console.log(`Leads checked across ${ids.length} businesses. Opportunity Score would change: ${leadChanges.length}.`);
  for (const change of leadChanges.slice(0, 20)) console.log(`  ${change.leadId}: ${change.from ?? "none"} → ${change.to}`);

  if (!apply) {
    console.log("Dry run: nothing changed. Run again with --apply to write these scores.");
    return;
  }
  console.log(`Done: updated ${scanChanges.length} scans and ${leadChanges.length} leads.`);
}

main().then(
  () => process.exit(0),
  (error) => {
    console.error(error);
    process.exit(1);
  },
);
