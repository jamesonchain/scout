/**
 * Captures real sample reports for the marketing site.
 *
 * Runs Scout's own search, scan and report pipeline in a dedicated
 * "Scout samples" workspace, then copies the chosen report into
 * src/content/samples/<slug>.json and its images into public/samples/<slug>/,
 * so the marketing pages never read the database. Paid calls are recorded in
 * usage_costs like any other scan.
 *
 * Usage: pnpm samples:capture "plumber|Sacramento, CA" "dentist|Leeds, UK"
 *
 * For each query it runs a search, scans up to SCANS_PER_SEARCH businesses
 * that list a website, and keeps the one with the highest Opportunity Score
 * whose scan produced screenshots.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { and, asc, desc, eq, inArray, isNotNull } from "drizzle-orm";
import type { SampleReport } from "@/content/samples/types";
import { db } from "@/db";
import { businesses, issues, leads, reports, scans, users } from "@/db/schema";
import { normalizeWebsite } from "@/lib/domain";
import { redesignCopySchema } from "@/lib/reports/redesign-copy";
import { slugify } from "@/lib/slug";
import { getCreditBalance, grantCredits, unlockLeads } from "@/server/credits/ledger";
import { runSearchInline } from "@/server/discovery/run";
import { createReport } from "@/server/reports/create";
import { runReportPreviewInline } from "@/server/reports/run-inline";
import { runScanInline } from "@/server/scan/run";
import { createSearch } from "@/server/searches/create";
import { getStorage } from "@/server/storage";
import { provisionWorkspaceForUser } from "@/server/workspaces/provision";

const SCANS_PER_SEARCH = 5;
const SAMPLES_USER = { id: "usr_scout_samples", email: "samples@scout.invalid", name: "Scout samples" };
const ROOT = process.cwd();

const EXTENSIONS: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/svg+xml": "svg",
  "image/gif": "gif",
};

function log(message: string) {
  console.log(`[samples] ${message}`);
}

async function samplesWorkspace() {
  await db
    .insert(users)
    .values({ ...SAMPLES_USER, emailVerified: true, onboardingCompletedAt: new Date() })
    .onConflictDoNothing();
  return provisionWorkspaceForUser(SAMPLES_USER);
}

async function ensureCredits(workspaceId: string, needed: number) {
  const balance = await getCreditBalance(workspaceId);
  if (balance >= needed) return;
  await grantCredits({
    workspaceId,
    amount: needed - balance,
    reason: "adjustment",
    idempotencyKey: `samples:${Date.now()}`,
    note: "Credits for capturing marketing samples",
  });
}

async function scanLead(workspaceId: string, lead: { id: string; businessId: string; domain: string; url: string }) {
  const [created] = await db
    .insert(scans)
    .values({ businessId: lead.businessId, domain: lead.domain, url: lead.url })
    .onConflictDoNothing()
    .returning({ id: scans.id });
  if (!created) {
    log(`  ${lead.domain}: a scan is already running, skipped`);
    return null;
  }
  await db.update(leads).set({ latestScanId: created.id }).where(eq(leads.id, lead.id));
  log(`  scanning ${lead.domain}`);
  await runScanInline(created.id, { workspaceId });
  return created.id;
}

async function saveFile(key: string | null, dir: string, name: string): Promise<string | null> {
  if (!key) return null;
  const file = await getStorage().get(key);
  if (!file) return null;
  const ext = EXTENSIONS[file.contentType] ?? "bin";
  writeFileSync(join(dir, `${name}.${ext}`), file.body);
  return `${name}.${ext}`;
}

async function saveRemote(url: string | undefined, dir: string, name: string): Promise<string | null> {
  if (!url) return null;
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(15_000) });
    const type = response.headers.get("content-type")?.split(";")[0]?.trim() ?? "";
    const ext = EXTENSIONS[type];
    if (!response.ok || !ext) return null;
    writeFileSync(join(dir, `${name}.${ext}`), new Uint8Array(await response.arrayBuffer()));
    return `${name}.${ext}`;
  } catch {
    return null;
  }
}

async function capture(query: string, workspaceId: string) {
  const [niche, location] = query.split("|").map((part) => part.trim());
  if (!niche || !location) throw new Error(`Expected "niche|location", got "${query}"`);
  log(`searching ${niche} in ${location}`);

  const search = await createSearch({ workspaceId, userId: SAMPLES_USER.id, niche, location, radiusKm: 15 });
  await runSearchInline(search.id);

  const candidates = await db
    .select({ id: leads.id, businessId: businesses.id, domain: businesses.domain, website: businesses.website })
    .from(leads)
    .innerJoin(businesses, eq(businesses.id, leads.businessId))
    .where(and(eq(leads.searchId, search.id), isNotNull(businesses.domain), isNotNull(businesses.website)))
    .orderBy(asc(leads.createdAt))
    .limit(SCANS_PER_SEARCH);
  log(`found ${candidates.length} businesses with a website to scan`);
  if (candidates.length === 0) return null;

  await ensureCredits(workspaceId, candidates.length);
  await unlockLeads({ workspaceId, leadIds: candidates.map((c) => c.id), actorId: SAMPLES_USER.id });

  for (const candidate of candidates) {
    const url = normalizeWebsite(candidate.website);
    if (!url || !candidate.domain) continue;
    await scanLead(workspaceId, { id: candidate.id, businessId: candidate.businessId, domain: candidate.domain, url });
  }

  const [best] = await db
    .select({ leadId: leads.id, scanId: scans.id, score: scans.opportunityScore })
    .from(leads)
    .innerJoin(scans, eq(scans.id, leads.latestScanId))
    .where(
      and(
        inArray(
          leads.id,
          candidates.map((c) => c.id),
        ),
        eq(scans.status, "completed"),
        isNotNull(scans.screenshotDesktopKey),
        isNotNull(scans.opportunityScore),
      ),
    )
    .orderBy(desc(scans.opportunityScore))
    .limit(1);
  if (!best) {
    log("no scan completed with screenshots; nothing to keep");
    return null;
  }

  const created = await createReport({ workspaceId, leadId: best.leadId, actorId: SAMPLES_USER.id });
  if (!created.ok) throw new Error(`Could not create a report: ${created.reason}`);
  log(`drawing the redesign preview for report ${created.slug}`);
  await runReportPreviewInline(created.reportId);

  return writeSnapshot(created.reportId, { niche, location });
}

async function writeSnapshot(reportId: string, search: SampleReport["search"]) {
  const [row] = await db
    .select({ report: reports, scan: scans, business: businesses })
    .from(reports)
    .innerJoin(scans, eq(scans.id, reports.scanId))
    .innerJoin(businesses, eq(businesses.id, scans.businessId))
    .where(eq(reports.id, reportId))
    .limit(1);
  if (!row) throw new Error("Report is missing");
  const { report, scan, business } = row;
  const website = business.website;
  const score = scan.opportunityScore;
  if (!website || score === null) throw new Error("Report is incomplete");
  const reportTheme = report.theme ?? { primary: "#18181b" };

  // "Acme Plumbing - Emergency Plumber in Leeds" → "acme-plumbing-leeds".
  const shortName = business.name.split(/\s+[-|–—:]\s+/)[0] ?? business.name;
  const slug = slugify(`${shortName} ${business.city ?? ""}`, { maxLength: 60, fallback: "sample" });
  const dir = join(ROOT, "public", "samples", slug);
  mkdirSync(dir, { recursive: true });

  const [desktop, mobile, redesign, logo] = await Promise.all([
    saveFile(scan.screenshotDesktopKey, dir, "desktop"),
    saveFile(scan.screenshotMobileKey, dir, "mobile"),
    saveFile(report.redesignImageKey, dir, "redesign"),
    saveRemote(reportTheme.logoUrl, dir, "logo"),
  ]);
  if (!desktop) throw new Error("Desktop screenshot is missing");

  const found = await db
    .select({
      category: issues.category,
      severity: issues.severity,
      title: issues.title,
      description: issues.description,
      fix: issues.fix,
    })
    .from(issues)
    .where(eq(issues.scanId, scan.id))
    .orderBy(asc(issues.sortOrder));

  const copy = redesignCopySchema.safeParse(report.redesignCopy);
  const theme = { primary: reportTheme.primary, ...(reportTheme.accent ? { accent: reportTheme.accent } : {}) };
  const at = (file: string | null) => (file ? `/samples/${slug}/${file}` : null);
  const sample: SampleReport = {
    slug,
    search,
    business: { name: business.name, website, city: business.city, category: business.category },
    auditedAt: (scan.completedAt ?? scan.createdAt).toISOString(),
    opportunityScore: score,
    categoryScores: scan.categoryScores ?? {},
    issueCount: found.length,
    issues: found,
    theme,
    redesignCopy: copy.success ? copy.data : null,
    images: { desktop: at(desktop)!, mobile: at(mobile), redesign: at(redesign), logo: at(logo) },
  };

  const out = join(ROOT, "src", "content", "samples", `${slug}.json`);
  writeFileSync(out, `${JSON.stringify(sample, null, 2)}\n`);
  log(`wrote ${out} (score ${sample.opportunityScore}, ${found.length} issues)`);
  return sample;
}

async function main() {
  const queries = process.argv.slice(2);
  if (queries.length === 0) {
    console.error('Usage: pnpm samples:capture "plumber|Sacramento, CA" ["dentist|Leeds, UK" ...]');
    process.exit(1);
  }
  const workspace = await samplesWorkspace();
  for (const query of queries) {
    try {
      await capture(query, workspace.id);
    } catch (error) {
      console.error(`[samples] ${query} failed:`, error);
    }
  }
  process.exit(0);
}

void main();
