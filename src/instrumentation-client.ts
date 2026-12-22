import * as Sentry from "@sentry/nextjs";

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

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
