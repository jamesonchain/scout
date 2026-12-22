/**
 * Adds Scout's real outreach drafts to the captured sample reports.
 *
 * For each src/content/samples/*.json, finds the sample's lead in the
 * "Scout samples" workspace, runs the same generateOutreach the app runs,
 * and stores the drafts in the snapshot. The workspace signs drafts with
 * "Your name", and report links are stored as {{report_link}} so the
 * marketing site points them at the sample's own page.
 *
 * Usage: pnpm samples:drafts
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { and, desc, eq } from "drizzle-orm";
import { REPORT_LINK_TOKEN } from "@/config/outreach";
import type { SampleReport } from "@/content/samples/types";
import { db } from "@/db";
import { businesses, leads, reports, workspaces } from "@/db/schema";
import { normalizeWebsite } from "@/lib/domain";
import { generateOutreach } from "@/server/outreach/generate";
import { getLeadOutreach } from "@/server/outreach/queries";

const SAMPLES_USER_ID = "usr_scout_samples";
const SAMPLES_DIR = join(process.cwd(), "src", "content", "samples");

async function main() {
  const workspace = await db.query.workspaces.findFirst({ where: eq(workspaces.ownerId, SAMPLES_USER_ID) });
  if (!workspace) throw new Error("No samples workspace. Run pnpm samples:capture first.");
  await db
    .update(workspaces)
    .set({ ctaName: "Your name", serviceType: "web_design" })
    .where(eq(workspaces.id, workspace.id));

  for (const file of readdirSync(SAMPLES_DIR).filter((f) => f.endsWith(".json"))) {
    const path = join(SAMPLES_DIR, file);
    const sample = JSON.parse(readFileSync(path, "utf8")) as SampleReport;
    const website = normalizeWebsite(sample.business.website);

    const [row] = await db
      .select({ leadId: leads.id, slug: reports.slug })
      .from(leads)
      .innerJoin(businesses, eq(businesses.id, leads.businessId))
      .innerJoin(reports, eq(reports.leadId, leads.id))
      .where(and(eq(leads.workspaceId, workspace.id), eq(businesses.website, sample.business.website)))
      .orderBy(desc(reports.createdAt))
      .limit(1);
    if (!row) {
      console.error(`[drafts] ${sample.slug}: no lead with a report for ${website}`);
      continue;
    }

    const result = await generateOutreach({ workspaceId: workspace.id, leadId: row.leadId, actorId: SAMPLES_USER_ID });
    if (!result.ok) {
      console.error(`[drafts] ${sample.slug}: ${result.reason}`);
      continue;
    }
    const drafts = await getLeadOutreach(workspace.id, row.leadId);
    if (!drafts) {
      console.error(`[drafts] ${sample.slug}: drafts were not saved`);
      continue;
    }

    // Swap the shared report link for a token the marketing site fills in.
    const tokenize = (body: string) => body.replaceAll(/https?:\/\/[^\s]+\/r\/[A-Za-z0-9_-]+/g, REPORT_LINK_TOKEN);
    sample.outreach = {
      subjects: drafts.initial.friendly.subjectOptions,
      friendly: tokenize(drafts.initial.friendly.body),
      direct: tokenize(drafts.initial.direct.body),
      expert: tokenize(drafts.initial.expert.body),
      followUps: [tokenize(drafts.followUps[0].body), tokenize(drafts.followUps[1].body)],
    };
    writeFileSync(path, `${JSON.stringify(sample, null, 2)}\n`);
    console.log(`[drafts] ${sample.slug}: wrote ${sample.outreach.subjects.length} subjects and 5 drafts`);
  }
  process.exit(0);
}

void main();
