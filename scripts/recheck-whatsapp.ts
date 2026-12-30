/**
 * Re-checks every active lead's WhatsApp with the current rules: confirmed
 * only when the business publishes WhatsApp, possible for a mobile where
 * WhatsApp is common, call only otherwise. Scout works the level out when a
 * page loads, so nothing about it is stored. This reports, per country, how
 * many leads used to show a WhatsApp button for a plain phone number and
 * what each lead gets now. With --apply it also deletes saved WhatsApp
 * contacts whose number isn't a valid phone number, which could never open.
 * No outside service is asked whether a number is on WhatsApp.
 *
 * Usage:
 *   pnpm whatsapp:recheck            (dry run: reports only, writes nothing)
 *   pnpm whatsapp:recheck --apply    (also deletes the invalid WhatsApp contacts)
 *   DATABASE_URL=... pnpm whatsapp:recheck   for another database
 * --apply refuses a production database (us-east-2) unless --production is given too.
 */
import { and, eq, inArray, isNull } from "drizzle-orm";
import { db } from "@/db";
import { brandKits, businessContacts, businesses, leads, scans } from "@/db/schema";
import { toInternational } from "@/lib/outreach/phone";
import { reachColumns, reachOf } from "@/server/leads/reach";

const apply = process.argv.includes("--apply");
const production = (process.env.DATABASE_URL ?? "").includes("us-east-2");

type Tally = { leads: number; before: number; confirmed: number; possible: number; callOnly: number };
const empty = (): Tally => ({ leads: 0, before: 0, confirmed: 0, possible: 0, callOnly: 0 });

/** The old rule: a WhatsApp link, or any phone with an international form. */
function hadWhatsAppButton(contact: Parameters<typeof reachOf>[0]): boolean {
  if (contact.saved.some((c) => c.kind === "whatsapp")) return true;
  const phones = [contact.phone, ...contact.saved.filter((c) => c.kind === "phone").map((c) => c.value), ...(contact.site?.phoneLinks ?? [])];
  return phones.some((p) => p && toInternational(p, contact.countryCode));
}

async function main() {
  if (apply && production && !process.argv.includes("--production")) {
    throw new Error("This looks like the production database. Run the dry run there, or add --production to apply.");
  }
  const rows = await db
    .select({ id: leads.id, contact: reachColumns })
    .from(leads)
    .innerJoin(businesses, eq(businesses.id, leads.businessId))
    .leftJoin(scans, eq(scans.id, leads.latestScanId))
    .leftJoin(brandKits, eq(brandKits.businessId, businesses.id))
    .where(isNull(leads.archivedAt));

  const byCountry = new Map<string, Tally>();
  const total = empty();
  const lostButton: string[] = [];
  for (const row of rows) {
    const country = row.contact.countryCode ?? "unknown";
    const tally = byCountry.get(country) ?? empty();
    byCountry.set(country, tally);
    const before = hadWhatsAppButton(row.contact);
    const level = reachOf(row.contact).direct.whatsappLevel;
    for (const t of [tally, total]) {
      t.leads += 1;
      if (before) t.before += 1;
      if (level === "confirmed") t.confirmed += 1;
      else if (level === "possible") t.possible += 1;
      else t.callOnly += 1;
    }
    if (before && level !== "confirmed") lostButton.push(row.id);
  }

  console.log(`${apply ? "Apply" : "Dry run"}: ${rows.length} active leads.`);
  console.log("country   leads  had WhatsApp button  confirmed  possible  call only");
  for (const [country, t] of [...byCountry].sort((a, b) => b[1].leads - a[1].leads)) {
    console.log(
      `${country.padEnd(8)} ${String(t.leads).padStart(6)} ${String(t.before).padStart(20)} ${String(t.confirmed).padStart(10)} ${String(t.possible).padStart(9)} ${String(t.callOnly).padStart(10)}`,
    );
  }
  console.log(
    `All: ${total.before} showed a WhatsApp button before; now ${total.confirmed} confirmed, ${total.possible} possible (Call first), ${total.callOnly} call only.`,
  );
  console.log(`${lostButton.length} leads no longer show a WhatsApp button${lostButton.length ? `, for example ${lostButton.slice(0, 10).join(", ")}` : ""}.`);

  // Saved WhatsApp contacts that can't be a phone number never open a chat.
  const saved = await db
    .select({ id: businessContacts.id, value: businessContacts.value })
    .from(businessContacts)
    .where(eq(businessContacts.kind, "whatsapp"));
  const invalid = saved.filter((c) => !toInternational(`+${c.value.replace(/\D/g, "")}`, null)).map((c) => c.id);
  if (!apply) {
    console.log(`${invalid.length} of ${saved.length} saved WhatsApp contacts aren't valid numbers; --apply deletes them.`);
    return;
  }
  for (let i = 0; i < invalid.length; i += 500) {
    await db.delete(businessContacts).where(and(eq(businessContacts.kind, "whatsapp"), inArray(businessContacts.id, invalid.slice(i, i + 500))));
  }
  console.log(`Deleted ${invalid.length} of ${saved.length} saved WhatsApp contacts that weren't valid numbers.`);
}

main().then(
  () => process.exit(0),
  (error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  },
);
