/**
 * Compares the five Creem products in the environment with Scout's plans:
 * name, price, currency and billing period. Prints no keys or secrets.
 *
 *   CREEM_API_KEY=… CREEM_PRODUCT_STARTER=… … pnpm creem:check
 */
import { loadEnvConfig } from "@next/env";
import { CREEM_PRODUCT_ENV, PAID_PLAN_IDS } from "../src/config/billing";
import { getPlan } from "../src/config/plans";
import { creemApiBase } from "../src/server/payments/creem/base";

loadEnvConfig(process.cwd());

type Product = { id: string; name?: string; price?: number; currency?: string; billing_type?: string; billing_period?: string };

const PERIODS: Record<string, string> = { pro_monthly: "month", pro_yearly: "year" };

async function main() {
  const apiKey = process.env.CREEM_API_KEY;
  if (!apiKey) throw new Error("CREEM_API_KEY is not set.");
  const base = creemApiBase(apiKey);
  console.log(`Checking products on ${base.includes("test-") ? "Creem's TEST API" : "Creem's live API"}.\n`);
  let problems = 0;
  for (const planId of PAID_PLAN_IDS) {
    const plan = getPlan(planId);
    const id = process.env[CREEM_PRODUCT_ENV[planId]];
    if (!id) {
      console.log(`✗ ${plan.name} (${planId}): ${CREEM_PRODUCT_ENV[planId]} is not set.`);
      problems++;
      continue;
    }
    const response = await fetch(`${base}/products?product_id=${encodeURIComponent(id)}`, { headers: { "x-api-key": apiKey } });
    if (!response.ok) {
      console.log(`✗ ${plan.name} (${planId}): Creem answered ${response.status} for ${id}.`);
      problems++;
      continue;
    }
    const product = (await response.json()) as Product;
    const expectedType = PERIODS[planId] ? "recurring" : "onetime";
    const issues = [
      product.price !== plan.priceCents ? `price ${product.price} ≠ ${plan.priceCents}` : null,
      (product.currency ?? "").toLowerCase() !== "usd" ? `currency ${product.currency}` : null,
      product.billing_type !== expectedType ? `billing ${product.billing_type} ≠ ${expectedType}` : null,
      PERIODS[planId] && !(product.billing_period ?? "").includes(PERIODS[planId]) ? `period ${product.billing_period} is not every ${PERIODS[planId]}` : null,
    ].filter(Boolean);
    if (issues.length > 0) problems++;
    console.log(`${issues.length ? "✗" : "✓"} ${plan.name} (${planId}): "${product.name}" ${issues.length ? issues.join(", ") : "matches"}`);
  }
  console.log(problems ? `\n${problems} product(s) need fixing in Creem.` : "\nAll five products match Scout's plans.");
  process.exitCode = problems ? 1 : 0;
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
