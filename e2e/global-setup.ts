import { execSync } from "node:child_process";

/**
 * Starts the local test Postgres from docker-compose.yml and applies every
 * migration before any test runs. scripts/prepare-test-db.ts refuses a
 * DATABASE_URL_TEST that is not local, so tests can never write to Neon.
 */
export default function globalSetup() {
  const run = (command: string) => execSync(command, { stdio: "inherit" });
  run("pnpm -s db:test:up");
  run("pnpm -s db:test:prepare");
}
