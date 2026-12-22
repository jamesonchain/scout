import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.E2E_PORT ?? 3100);
const baseURL = `http://localhost:${PORT}`;
const STORAGE_STATE = "e2e/.auth/user.json";

/**
 * End-to-end tests run against a production build so they exercise what
 * ships. Locally an already running server on the port is reused.
 *
 * Signed out specs live in e2e/*.spec.ts. Signed in specs live in
 * e2e/app/ and use a test user created by auth.setup.ts and removed by
 * auth.teardown.ts.
 */
export default defineConfig({
  testDir: "./e2e",
  // Server actions round trip to a remote Postgres, so allow more than the 5s default.
  expect: { timeout: 10_000 },
  fullyParallel: true,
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
    command: `pnpm build && pnpm start --port ${PORT}`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 240_000,
  },
});
