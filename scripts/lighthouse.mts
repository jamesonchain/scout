/**
 * Runs Lighthouse on the marketing pages, on mobile and desktop, and fails
 * if any category scores under 95. Point it at a production build:
 *
 *   pnpm build && pnpm start --port 3200
 *   pnpm lighthouse http://localhost:3200
 *
 * Uses Playwright's Chromium, so no separate Chrome install is needed. Runs
 * on Node's own TypeScript support rather than tsx: tsx adds helpers to
 * functions that Lighthouse sends into the page, which then fail there.
 */
import { chromium } from "@playwright/test";
import lighthouse from "lighthouse";
import desktopConfig from "lighthouse/core/config/desktop-config.js";

const PAGES = [
  "/",
  "/pricing",
  "/features",
  "/how-it-works",
  "/examples",
  "/examples/paul-calder-dental-leeds",
  "/for/web-designers",
  "/for/seo-freelancers",
  "/for/agencies",
  "/blog",
  "/blog/how-the-opportunity-score-works",
  "/blog/cold-email-to-local-businesses",
  "/changelog",
  "/help",
  "/help/credits",
  "/help/cold-email",
  "/privacy",
  "/terms",
  "/refund-policy",
  "/acceptable-use",
];

const CATEGORIES = ["performance", "accessibility", "best-practices", "seo"] as const;
const MINIMUM = 95;
const PORT = 9333;

type Row = { path: string; formFactor: "mobile" | "desktop"; scores: Record<(typeof CATEGORIES)[number], number> };

async function audit(url: string, formFactor: Row["formFactor"]) {
  const result = await lighthouse(
    url,
    { port: PORT, output: "json", logLevel: "error", onlyCategories: [...CATEGORIES] },
    formFactor === "desktop" ? desktopConfig : undefined,
  );
  if (!result) throw new Error(`Lighthouse returned nothing for ${url}`);
  const { lhr } = result;
  const scores = Object.fromEntries(
    CATEGORIES.map((id) => [id, Math.round((lhr.categories[id]?.score ?? 0) * 100)]),
  ) as Row["scores"];
  const failing = CATEGORIES.filter((id) => scores[id] < MINIMUM).flatMap((id) =>
    (lhr.categories[id]?.auditRefs ?? [])
      .map((ref) => lhr.audits[ref.id])
      .filter((a) => a && a.score !== null && a.score < 0.9 && a.scoreDisplayMode !== "informative")
      .map((a) => `    ${id}: ${a!.title}${a!.displayValue ? ` (${a!.displayValue})` : ""}`),
  );
  return { scores, failing };
}

async function main() {
  const base = (process.argv[2] ?? "http://localhost:3200").replace(/\/$/, "");
  const browser = await chromium.launch({ args: [`--remote-debugging-port=${PORT}`] });
  const rows: Row[] = [];
  const notes: string[] = [];
  try {
    for (const formFactor of ["mobile", "desktop"] as const) {
      for (const path of PAGES) {
        // A warm-up load so the first audit does not pay for compiling or cold caches.
        await fetch(base + path);
        const { scores, failing } = await audit(base + path, formFactor);
        rows.push({ path, formFactor, scores });
        console.log(`${formFactor.padEnd(8)}${path.padEnd(40)}${CATEGORIES.map((c) => String(scores[c]).padStart(5)).join("")}`);
        if (failing.length) notes.push(`${formFactor} ${path}`, ...failing);
      }
    }
  } finally {
    await browser.close();
  }

  const below = rows.filter((r) => CATEGORIES.some((c) => r.scores[c] < MINIMUM));
  console.log(`\nColumns: ${CATEGORIES.join(", ")}`);
  if (notes.length) console.log(`\nAudits holding scores down:\n${notes.join("\n")}`);
  if (below.length) {
    console.error(`\n${below.length} of ${rows.length} runs scored under ${MINIMUM} in at least one category.`);
    process.exitCode = 1;
  } else {
    console.log(`\nAll ${rows.length} runs scored ${MINIMUM} or more in every category.`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
