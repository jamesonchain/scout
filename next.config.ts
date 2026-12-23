import createMDX from "@next/mdx";
import { withSentryConfig } from "@sentry/nextjs/config";
import type { NextConfig } from "next";

const posthogHost = process.env.NEXT_PUBLIC_POSTHOG_HOST ?? "https://us.i.posthog.com";
const posthogAssetsHost = posthogHost.replace(".i.posthog.com", "-assets.i.posthog.com");

const nextConfig: NextConfig = {
  // Sentry DSNs are public; expose it to the browser without renaming the variable.
  env: {
    SENTRY_DSN: process.env.SENTRY_DSN ?? "",
    // Shown in client components too (footer, error screens), so it is baked in at build time.
    SUPPORT_EMAIL: process.env.SUPPORT_EMAIL ?? "",
    // Netlify sets CONTEXT (production, deploy-preview, branch-deploy) only
    // during the build, so it is baked in for Sentry's environment tag.
    DEPLOY_CONTEXT: process.env.CONTEXT ?? "",
  },
  cacheComponents: true,
  // Native binary: load it from node_modules at runtime instead of bundling it.
  serverExternalPackages: ["@resvg/resvg-js"],
  // Fonts read from disk by image and PDF rendering.
  outputFileTracingIncludes: {
    "/*": ["./assets/fonts/**/*"],
  },
  partialPrefetching: true,
  // First-party proxy for PostHog so analytics isn't blocked by ad blockers.
  async rewrites() {
    return [
      { source: "/ingest/static/:path*", destination: `${posthogAssetsHost}/static/:path*` },
      { source: "/ingest/:path*", destination: `${posthogHost}/:path*` },
    ];
  },
  // The service worker must never be cached, or fixes to it would take days to reach browsers.
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Security-Policy", value: "default-src 'self'; script-src 'self'" },
        ],
      },
    ];
  },
  skipTrailingSlashRedirect: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

// Compiles .mdx files imported by the blog.
const withMDX = createMDX({
  // Plugins by name so Turbopack can load them. remark-gfm adds tables.
  options: { remarkPlugins: [["remark-gfm", {}]] },
});

export default withSentryConfig(withMDX(nextConfig), {
  // Source maps upload only when SENTRY_AUTH_TOKEN is set (an org token
  // carries the organization). Builds without it skip the upload.
  authToken: process.env.SENTRY_AUTH_TOKEN,
  project: "scout",
  silent: !process.env.CI,
  widenClientFileUpload: true,
  telemetry: false,
});
