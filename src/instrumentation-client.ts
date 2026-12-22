import * as Sentry from "@sentry/nextjs";
import posthog from "posthog-js";

// SENTRY_DSN is exposed to the browser through next.config `env` (DSNs are public).
const sentryDsn = process.env.SENTRY_DSN;

if (sentryDsn) {
  Sentry.init({
    dsn: sentryDsn,
    environment: process.env.NODE_ENV,
    tracesSampleRate: process.env.NODE_ENV === "production" ? 0.1 : 1,
    dataCollection: { userInfo: false, cookies: false },
  });
}

// PostHog starts only when a project key is set. Events go through the
// first-party /ingest proxy (see next.config.ts) so ad blockers don't drop them.
const posthogKey = process.env.NEXT_PUBLIC_POSTHOG_KEY;

if (posthogKey) {
  posthog.init(posthogKey, {
    api_host: "/ingest",
    ui_host: process.env.NEXT_PUBLIC_POSTHOG_HOST?.replace(".i.posthog.com", ".posthog.com"),
    person_profiles: "identified_only",
    capture_pageview: "history_change",
    capture_pageleave: true,
    respect_dnt: true,
  });
}

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
