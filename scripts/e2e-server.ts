/**
 * Starts the production build for end-to-end tests, connected to the local
 * test database instead of Neon. Playwright runs this as its web server.
 * Usage: pnpm e2e:server (after pnpm build)
 */
import { spawn } from "node:child_process";
import { loadEnvConfig } from "@next/env";
import { isLocalDatabaseUrl } from "../src/lib/db-url";
import { E2E_ADMIN_ENV } from "../e2e/support/admin-env";
import { E2E_BILLING_ENV } from "../e2e/support/billing-env";

loadEnvConfig(process.cwd());

const url = process.env.DATABASE_URL_TEST;
if (!url || !isLocalDatabaseUrl(url)) {
  console.error("DATABASE_URL_TEST must point at the local test database. See .env.example.");
  process.exit(1);
}

const port = process.env.E2E_PORT ?? "3100";
// Next loads .env.local too, but never overrides variables already set here.
const child = spawn("pnpm", ["exec", "next", "start", "--port", port], {
  stdio: "inherit",
  // Billing uses a fake token and test products and secret, so tests can send
  // signed webhooks and can never reach the real Polar sandbox. Only the
  // test admin is on the admin list. Turnstile is off: its widget and
  // verdicts come from Cloudflare, and tests must not depend on the network.
  env: {
    ...process.env,
    DATABASE_URL: url,
    ...E2E_BILLING_ENV,
    ...E2E_ADMIN_ENV,
    NEXT_PUBLIC_TURNSTILE_SITE_KEY: "",
    TURNSTILE_SECRET_KEY: "",
  },
});

for (const signal of ["SIGINT", "SIGTERM"] as const) process.on(signal, () => child.kill(signal));
child.on("exit", (code) => process.exit(code ?? 0));
