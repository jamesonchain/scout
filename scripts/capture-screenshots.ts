/**
 * Takes the product screenshots for the marketing site from the real app.
 *
 * Signs in as the "Scout samples" workspace (the one `pnpm samples:capture`
 * fills with real searches, scans and reports), opens each screen in light
 * and dark mode, and saves compressed WebP files to public/product/. The
 * session it creates is deleted at the end.
 *
 * Usage: pnpm product:screenshots [base url, default http://localhost:3000] [public url]
 * The app at that URL must use the same DATABASE_URL as this script.
 *
 * To show your real domain in the screenshots before the samples exist in
 * production, run a local build whose NEXT_PUBLIC_APP_URL is the real
 * domain and pass that domain as the public url: stored images are linked
 * under it, so their requests are answered by the local server instead.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import * as nextEnvModule from "@next/env";
import { chromium, type Page } from "@playwright/test";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { testUtils } from "better-auth/plugins";
import { and, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import sharp from "sharp";
import { DEMO_SAMPLE } from "../src/content/samples";
import { TOUR_COOKIE } from "../src/lib/tour";
import { accounts } from "../src/db/schema/accounts";
import { businesses } from "../src/db/schema/businesses";
import { leads } from "../src/db/schema/leads";
import { reports } from "../src/db/schema/reports";
import { sessions } from "../src/db/schema/sessions";
import { users } from "../src/db/schema/users";
import { verifications } from "../src/db/schema/verifications";
import { workspaces } from "../src/db/schema/workspaces";

const nextEnv = (nextEnvModule as typeof nextEnvModule & { default?: typeof nextEnvModule }).default ?? nextEnvModule;
nextEnv.loadEnvConfig(process.cwd());

const SAMPLES_USER_ID = "usr_scout_samples";
const OUT_DIR = join(process.cwd(), "public", "product");
const VIEWPORT = { width: 1440, height: 900 };

type Ids = { leadId: string; searchId: string; reportSlug: string };
type Shot = { name: string; path: (ids: Ids) => string; prepare?: (page: Page) => Promise<void> };

/** Scrolls so the first heading with this text sits just below the top bar. */
function scrollTo(name: string, role: "heading" | "text" = "heading") {
  return async (page: Page) => {
    const target = role === "heading" ? page.getByRole("heading", { name, exact: true }).first() : page.getByText(name, { exact: true }).first();
    await target.evaluate((node) => node.scrollIntoView({ block: "start" }));
    await page.mouse.wheel(0, -24);
    await page.waitForTimeout(500);
  };
}

const SHOTS: Shot[] = [
  { name: "overview", path: () => "/overview" },
  { name: "leads", path: () => "/leads" },
  { name: "lead", path: ({ leadId }) => `/leads/${leadId}` },
  { name: "outreach", path: ({ leadId }) => `/leads/${leadId}`, prepare: scrollTo("Outreach") },
  { name: "pipeline", path: () => "/pipeline" },
  { name: "searches", path: ({ searchId }) => `/searches/${searchId}` },
  { name: "contacts", path: ({ leadId }) => `/leads/${leadId}`, prepare: scrollTo("Contacts found", "text") },
  { name: "outreach-log", path: ({ leadId }) => `/leads/${leadId}`, prepare: scrollTo("Outreach log") },
  { name: "report", path: ({ reportSlug }) => `/r/${reportSlug}` },
  { name: "billing", path: () => "/settings/billing" },
  { name: "notifications", path: () => "/settings/notifications" },
  { name: "team", path: () => "/settings/team" },
  { name: "branding", path: () => "/settings/branding" },
  { name: "sender", path: () => "/settings/outreach" },
];

async function main() {
  const base = process.argv[2] ?? "http://localhost:3000";
  const publicUrl = process.argv[3]?.replace(/\/$/, "") ?? null;
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const db = drizzle({ client: pool, casing: "snake_case" });
  const auth = betterAuth({
    baseURL: process.env.BETTER_AUTH_URL,
    secret: process.env.BETTER_AUTH_SECRET,
    database: drizzleAdapter(db, {
      provider: "pg",
      schema: { user: users, session: sessions, account: accounts, verification: verifications },
    }),
    plugins: [testUtils()],
  });

  const [workspace] = await db.select().from(workspaces).where(eq(workspaces.ownerId, SAMPLES_USER_ID)).limit(1);
  if (!workspace) throw new Error("No samples workspace. Run pnpm samples:capture first.");
  // The lead page shows the same business the home page demo opens with.
  const [lead] = await db
    .select({ id: leads.id, searchId: leads.searchId })
    .from(leads)
    .innerJoin(businesses, eq(businesses.id, leads.businessId))
    .where(and(eq(leads.workspaceId, workspace.id), eq(businesses.website, DEMO_SAMPLE.business.website)))
    .limit(1);
  if (!lead) throw new Error(`No lead for ${DEMO_SAMPLE.business.website} in the samples workspace.`);
  if (!lead.searchId) throw new Error("The sample lead is not linked to a search.");
  const ids: Ids = { leadId: lead.id, searchId: lead.searchId, reportSlug: "" };
  // The lead page creates the report on its first visit, so look it up once the lead shots ran.
  const reportSlug = async () => {
    for (let attempt = 0; attempt < 20; attempt++) {
      const [report] = await db.select({ slug: reports.slug }).from(reports).where(eq(reports.leadId, lead.id)).limit(1);
      if (report) return report.slug;
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
    throw new Error("The sample lead has no report and the lead page did not create one.");
  };

  const ctx = await auth.$context;
  const host = new URL(base).hostname;
  const cookies = await ctx.test.getCookies({ userId: SAMPLES_USER_ID, domain: host });
  mkdirSync(OUT_DIR, { recursive: true });

  const browser = await chromium.launch();
  try {
    for (const theme of ["light", "dark"] as const) {
      const context = await browser.newContext({ viewport: VIEWPORT, deviceScaleFactor: 2, colorScheme: theme });
      await context.addCookies([
        ...cookies.map((c) => ({ ...c, domain: host, path: c.path ?? "/", secure: false, sameSite: "Lax" as const })),
        // The first run tour would cover the dashboard.
        { name: TOUR_COOKIE, value: "done", domain: host, path: "/", secure: false, sameSite: "Lax" as const },
      ]);
      await context.addInitScript((value) => localStorage.setItem("theme", value), theme);
      if (publicUrl && publicUrl !== base) {
        // Stored files are linked under the public url; fetch them from the local server.
        await context.route(`${publicUrl}/api/files/**`, async (route) => {
          const path = route.request().url().slice(publicUrl.length);
          await route.fulfill({ response: await route.fetch({ url: `${base}${path}` }) });
        });
      }
      const page = await context.newPage();
      for (const shot of SHOTS) {
        if (shot.name === "report" && !ids.reportSlug) ids.reportSlug = await reportSlug();
        await page.goto(`${base}${shot.path(ids)}`, { waitUntil: "networkidle", timeout: 120_000 });
        // The dev server's floating indicator is not part of the product.
        await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
        await page.waitForTimeout(800);
        await shot.prepare?.(page);
        const png = await page.screenshot({ fullPage: false });
        const webp = await sharp(png).resize({ width: 1600 }).webp({ quality: 82 }).toBuffer();
        const file = join(OUT_DIR, `${shot.name}-${theme}.webp`);
        writeFileSync(file, webp);
        console.log(`[screenshots] ${file} (${Math.round(webp.length / 1024)} KB)`);
      }
      await context.close();
    }
  } finally {
    await browser.close();
    await db.delete(sessions).where(eq(sessions.userId, SAMPLES_USER_ID));
    await pool.end();
  }
}

void main();
