/**
 * Creates Scout's paid products at Polar and writes their ids into
 * .env.local. Safe to run repeatedly: a product tagged with the same plan id
 * is reused, never duplicated. Runs against POLAR_SERVER (sandbox unless set
 * to production).
 * Usage: pnpm polar:products
 */
import { readFileSync, writeFileSync } from "node:fs";
import { loadEnvConfig } from "@next/env";
import { createPolar } from "@polar-sh/sdk/2026-10";
import { PAID_PLAN_IDS, PLAN_PRODUCT_ENV, type PaidPlanId } from "../src/config/billing";
import { getPlan } from "../src/config/plans";

loadEnvConfig(process.cwd());

const ENV_FILE = ".env.local";
const PLAN_METADATA_KEY = "scout_plan";

const RECURRING_INTERVAL = { monthly: "month", yearly: "year" } as const;

function productName(planId: PaidPlanId) {
  const plan = getPlan(planId);
  if (planId === "pro_monthly") return "Scout Pro (monthly)";
  return `Scout ${plan.name}`;
}

/** Replaces KEY=... in the env file, or appends it when the key is missing. */
function writeEnvValue(text: string, key: string, value: string) {
  const line = new RegExp(`^${key}=.*$`, "m");
  return line.test(text) ? text.replace(line, `${key}=${value}`) : `${text.trimEnd()}\n${key}=${value}\n`;
}

async function main() {
  const accessToken = process.env.POLAR_ACCESS_TOKEN;
  if (!accessToken) throw new Error("POLAR_ACCESS_TOKEN is not set. Fill it in .env.local.");
  const environment = process.env.POLAR_SERVER === "production" ? "production" : "sandbox";

  const polar = createPolar({ accessToken, environment, eventQueue: null });

  const existing = new Map<string, string>();
  for (let page = 1; ; page += 1) {
    const result = await polar.products.list({ is_archived: false, limit: 100, page });
    for (const product of result.items) {
      const planId = product.metadata?.[PLAN_METADATA_KEY];
      if (typeof planId === "string" && !existing.has(planId)) existing.set(planId, product.id);
    }
    if (page >= result.pagination.max_page) break;
  }

  let envText = readFileSync(ENV_FILE, "utf8");
  for (const planId of PAID_PLAN_IDS) {
    const plan = getPlan(planId);
    let productId = existing.get(planId);
    if (productId) {
      console.log(`${productName(planId)}: already exists`);
    } else {
      const base = {
        name: productName(planId),
        description: plan.description,
        metadata: { [PLAN_METADATA_KEY]: planId, credits: plan.credits },
        prices: [{ amount_type: "fixed" as const, price_currency: "usd" as const, price_amount: plan.priceCents }],
      };
      const product =
        plan.interval === "one_time"
          ? await polar.products.create(base)
          : await polar.products.create({ ...base, recurring_interval: RECURRING_INTERVAL[plan.interval] });
      productId = product.id;
      console.log(`${productName(planId)}: created`);
    }
    envText = writeEnvValue(envText, PLAN_PRODUCT_ENV[planId], productId);
  }
  writeFileSync(ENV_FILE, envText);
  console.log(`Wrote ${PAID_PLAN_IDS.length} product ids to ${ENV_FILE} (${environment}).`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
