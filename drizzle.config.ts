import { loadEnvConfig } from "@next/env";
import { defineConfig } from "drizzle-kit";
import { directDatabaseUrl } from "./src/lib/db-url";

// Load .env.local the same way Next.js does, so drizzle-kit sees DATABASE_URL.
loadEnvConfig(process.cwd());

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema/index.ts",
  out: "./drizzle",
  casing: "snake_case",
  // The app runs on Neon's pooled host; migrations take locks, so they use the direct host it stands for.
  dbCredentials: {
    url: directDatabaseUrl(process.env.DATABASE_URL ?? ""),
  },
  strict: true,
  verbose: true,
});
