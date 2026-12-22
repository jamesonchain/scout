import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.E2E_PORT ?? 3100);
const baseURL = `http://localhost:${PORT}`;
const STORAGE_STATE = "e2e/.auth/user.json";

/**
 * End-to-end tests run against a production build so they exercise what
 * ships, connected to a local Postgres in Docker so results never depend on
 * the network. Neon stays for development and production.
 *
 * Signed out specs live in e2e/*.spec.ts. Signed in specs live in
 * e2e/app/ and use a test user created by auth.setup.ts and removed by
 * auth.teardown.ts.
 */
export default defineConfig({
  testDir: "./e2e",
  // Starts the local test Postgres and applies migrations before any test.
  globalSetup: "./e2e/global-setup.ts",
  // Server actions round trip to a remote Postgres, so allow more than the 5s default.
  // Latency to the database varies a lot from a laptop; 20s keeps slow trips from failing.
  expect: { timeout: 20_000 },
  fullyParallel: true,
  // Every signed in test writes to the same remote database; four workers
  // keep its round trips fast enough to stay well inside the timeouts.
  workers: process.env.CI ? 2 : 4,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL,
    trace: "on-first-retry",
  },
  projects: [
    { name: "setup", testMatch: /auth\.setup\.ts/, teardown: "teardown" },
    { name: "teardown", testMatch: /auth\.teardown\.ts/ },
    {
      name: "chromium",
      testIgnore: /app\//,
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "mobile",
      testIgnore: /app\//,
      use: { ...devices["Pixel 7"] },
    },
    {
      name: "app",
      testMatch: /app\/.*\.spec\.ts/,
      dependencies: ["setup"],
      use: { ...devices["Desktop Chrome"], storageState: STORAGE_STATE },
    },
  ],
  webServer: {
    // The server runs on the local test database (DATABASE_URL_TEST), never Neon.
    // Set E2E_SKIP_BUILD=1 to reuse the last production build.
    command: process.env.E2E_SKIP_BUILD ? "pnpm e2e:server" : "pnpm build && pnpm e2e:server",
    url: baseURL,
    // Never reuse a server that is already running: it may be on Neon.
    reuseExistingServer: false,
    timeout: 240_000,
  },
});
