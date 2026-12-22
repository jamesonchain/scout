import { withSentryConfig } from "@sentry/nextjs/config";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Sentry DSNs are public; expose it to the browser without renaming the variable.
  env: {
    SENTRY_DSN: process.env.SENTRY_DSN ?? "",
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default withSentryConfig(nextConfig, {
  // Source maps upload only when SENTRY_AUTH_TOKEN is set (an org token
  // carries the organization). Builds without it skip the upload.
  authToken: process.env.SENTRY_AUTH_TOKEN,
  project: "scout",
  silent: !process.env.CI,
  widenClientFileUpload: true,
  telemetry: false,
});
