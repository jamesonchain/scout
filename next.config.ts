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

export default nextConfig;
