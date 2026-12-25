/**
 * Gives back the credit spent on leads Scout has since found no way to
 * reach (no email, phone, WhatsApp, social page or contact form). New
 * lookups refund on their own; this catches leads charged before that.
 * Lists what it would refund unless run with --apply. Safe to run again:
 * each lead is refunded once, by its ledger key.
 * Usage: pnpm credits:refund-unreachable [--apply]   (DATABASE_URL=... for another database)
 */
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { creditLedger, leads } from "@/db/schema";
import { refundUnreachableLeads } from "@/server/credits/unreachable";
import { unreachableLeadIds } from "@/server/leads/reach";

async function main() {
  const apply = process.argv.includes("--apply");
  const charged = await db
    .select({ leadId: leads.id, businessId: leads.businessId })
    .from(creditLedger)
    .innerJoin(leads, eq(leads.id, creditLedger.leadId))
    .where(
      and(
        eq(creditLedger.reason, "lead_unlock"),
        sql`not exists (select 1 from ${creditLedger} r where r.idempotency_key = 'unreachable:' || ${leads.id})`,
      ),
    );
  const none = await unreachableLeadIds(charged.map((c) => c.leadId));
  const businesses = [...new Set(charged.filter((c) => none.has(c.leadId)).map((c) => c.businessId))];
  console.log(`${charged.length} charged leads checked; ${none.size} have no way to reach them, across ${businesses.length} businesses.`);
  if (!apply) {
    console.log("Dry run: nothing changed. Run again with --apply to refund them.");
    return;
  }
  let refunded = 0;
  for (const businessId of businesses) refunded += await refundUnreachableLeads(businessId);
  console.log(`Done: refunded ${refunded} credits.`);
}

main().then(
  () => process.exit(0),
  (error) => {
    console.error(error);
    process.exit(1);
  },
);
