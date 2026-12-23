import "server-only";
import { and, desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { businesses, leadEvents, leads, scans } from "@/db/schema";
import { capForDev } from "@/config/dev-cap";
import { MAX_BULK_SCAN } from "@/config/scan";
import { normalizeWebsite } from "@/lib/domain";
import { notifyIfCreditsLow } from "@/server/notifications/triggers/credits-low";
import { unlockLeads } from "@/server/credits/ledger";
import { chooseScanAction } from "./cache";
import { enqueueContacts, enqueueScans } from "./enqueue";
import { failScan } from "./progress";

export type ScanRequestResult =
  | { ok: true; outcomes: LeadScanOutcome[]; charged: number }
  | { ok: false; reason: "credits"; needed: number; balance: number };

export type LeadScanOutcome =
  | { leadId: string; status: "reused" | "joined" | "queued"; scanId: string }
  | { leadId: string; status: "skipped"; reason: "no_website" | "not_found" };

/**
 * Points each lead at a scan of its website: a cached one from the last 14
 * days, one already in progress, or a new one queued for the job runner.
 * The first scan of a lead unlocks it for one credit; later scans are free.
 * Leads are scoped to the workspace, so a member can only scan their own.
 */
export async function requestLeadScans(input: {
  workspaceId: string;
  leadIds: string[];
  actorId?: string | null;
}): Promise<ScanRequestResult> {
  const leadIds = [...new Set(input.leadIds)].slice(0, capForDev(MAX_BULK_SCAN));
  if (leadIds.length === 0) return { ok: true, outcomes: [], charged: 0 };

  const rows = await db
    .select({
      leadId: leads.id,
      businessId: businesses.id,
      domain: businesses.domain,
      website: businesses.website,
    })
    .from(leads)
    .innerJoin(businesses, eq(businesses.id, leads.businessId))
    .where(and(eq(leads.workspaceId, input.workspaceId), inArray(leads.id, leadIds)));

  const scannable = rows.filter((r) => r.domain && normalizeWebsite(r.website)).map((r) => r.leadId);
  const unlock = await unlockLeads({ workspaceId: input.workspaceId, leadIds: scannable, actorId: input.actorId });
  if (!unlock.ok) return { ok: false, reason: "credits", needed: unlock.needed, balance: unlock.balance };
  if (unlock.balance !== undefined) await notifyIfCreditsLow({ workspaceId: input.workspaceId, balance: unlock.balance });

  const now = new Date();
  const outcomes: LeadScanOutcome[] = [];
  const toEnqueue: string[] = [];
  // Leads in one request can share a domain; scan it once.
  const scanForDomain = new Map<string, { scanId: string; status: "reused" | "joined" | "queued"; score: number | null }>();

  for (const leadId of leadIds) {
    const row = rows.find((r) => r.leadId === leadId);
    if (!row) {
      outcomes.push({ leadId, status: "skipped", reason: "not_found" });
      continue;
    }
    const url = row.website ? normalizeWebsite(row.website) : null;
    if (!row.domain || !url) {
      outcomes.push({ leadId, status: "skipped", reason: "no_website" });
      continue;
    }

    let target = scanForDomain.get(row.domain);
    if (!target) {
      const [latest] = await db
        .select({
          id: scans.id,
          status: scans.status,
          createdAt: scans.createdAt,
          expiresAt: scans.expiresAt,
          opportunityScore: scans.opportunityScore,
        })
        .from(scans)
        .where(eq(scans.domain, row.domain))
        .orderBy(desc(scans.createdAt))
        .limit(1);
      const action = chooseScanAction(latest ?? null, now);
      if (latest && action === "reuse") {
        target = { scanId: latest.id, status: "reused", score: latest.opportunityScore };
      } else if (latest && action === "join") {
        target = { scanId: latest.id, status: "joined", score: null };
      } else {
        if (latest && (latest.status === "queued" || latest.status === "running")) {
          // Stuck for 15 minutes: retire it so a fresh scan can take its place.
          await failScan(latest.id, "This scan took too long and was stopped.");
        }
        const [created] = await db
          .insert(scans)
          .values({ businessId: row.businessId, domain: row.domain, url })
          .onConflictDoNothing()
          .returning({ id: scans.id });
        if (created) {
          toEnqueue.push(created.id);
          target = { scanId: created.id, status: "queued", score: null };
        } else {
          // Another request started a scan of this domain a moment ago: share it.
          const [active] = await db
            .select({ id: scans.id })
            .from(scans)
            .where(and(eq(scans.domain, row.domain), inArray(scans.status, ["queued", "running"])))
            .limit(1);
          if (!active) throw new Error(`Could not start or find a scan for ${row.domain}`);
          target = { scanId: active.id, status: "joined", score: null };
        }
      }
      scanForDomain.set(row.domain, target);
    }

    await db
      .update(leads)
      .set({ latestScanId: target.scanId, ...(target.status === "reused" ? { opportunityScore: target.score } : {}) })
      .where(eq(leads.id, leadId));
    if (target.status === "reused") {
      await db.insert(leadEvents).values({
        workspaceId: input.workspaceId,
        leadId,
        actorId: input.actorId ?? null,
        type: "scanned",
        data: { scanId: target.scanId, opportunityScore: target.score, cached: true },
      });
    }
    outcomes.push({ leadId, status: target.status, scanId: target.scanId });
  }

  await enqueueScans(toEnqueue, input.workspaceId);
  // A reused scan ran no job, so its contacts may never have been looked for.
  const reused = [...new Set([...scanForDomain.values()].filter((t) => t.status === "reused").map((t) => t.scanId))];
  await enqueueContacts(reused, input.workspaceId);
  return { ok: true, outcomes, charged: unlock.charged.length };
}
