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
  // Offline mode (see isOfflineE2e) runs jobs inline on recorded responses;
  // the keys below are blanked as well, so nothing can reach a real service.
  env: {
    ...process.env,
    DATABASE_URL: url,
    // Sign in only trusts requests from the app's own origin, which here is
    // the e2e server, not the dev server in .env.local.
    BETTER_AUTH_URL: `http://localhost:${port}`,
    NEXT_PUBLIC_APP_URL: `http://localhost:${port}`,
    ...E2E_BILLING_ENV,
    ...E2E_ADMIN_ENV,
    SCOUT_E2E_OFFLINE: "1",
    // AI writing is off in the product until it is turned back on; set
    // E2E_AI_ENABLED=true to run the AI outreach specs on the offline AI.
    AI_ENABLED: process.env.E2E_AI_ENABLED === "true" ? "true" : "false",
    // Fake GitHub keys so the button always shows; no test clicks it through
    // to GitHub. Apple stays behind its flag, off.
    GITHUB_CLIENT_ID: "e2e-github-client",
    GITHUB_CLIENT_SECRET: "e2e-github-secret",
    AUTH_APPLE_ENABLED: "false",
    NEXT_PUBLIC_TURNSTILE_SITE_KEY: "",
    TURNSTILE_SECRET_KEY: "",
    CONTEXT_DEV_API_KEY: "",
    PAGESPEED_API_KEY: "",
    AI_API_KEY: "",
    INNGEST_EVENT_KEY: "",
    INNGEST_SIGNING_KEY: "",
    R2_ACCOUNT_ID: "",
    R2_ACCESS_KEY_ID: "",
    R2_SECRET_ACCESS_KEY: "",
    R2_BUCKET: "",
    R2_PUBLIC_URL: "",
    SENTRY_DSN: "",
    // The launch price depends on the date and on Creem; its unit tests cover
    // it, and the e2e pricing specs see the list prices.
    CREEM_LAUNCH_DISCOUNT_CODE: "",
  },
});

for (const signal of ["SIGINT", "SIGTERM"] as const) process.on(signal, () => child.kill(signal));
child.on("exit", (code) => process.exit(code ?? 0));
