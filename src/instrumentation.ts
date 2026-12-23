import * as Sentry from "@sentry/nextjs";

/**
 * Server and edge instrumentation. Sentry only starts when SENTRY_DSN is set,
 * so local development and early stages run without it.
 */
export async function register() {
  const dsn = process.env.SENTRY_DSN;
  if (!dsn) return;

  Sentry.init({
    dsn,
    // Netlify's deploy context, baked in at build time (see next.config.ts).
    environment: process.env.DEPLOY_CONTEXT || process.env.NODE_ENV,
    tracesSampleRate: process.env.NODE_ENV === "production" ? 0.1 : 1,
    dataCollection: { userInfo: false, cookies: false },
  });
}

export const onRequestError = Sentry.captureRequestError;
