"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";
import { siteConfig } from "@/config/site";
import "./globals.css";

/**
 * Last-resort error boundary for errors thrown in the root layout.
 * Renders its own <html> because the root layout failed.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="en">
      <body className="flex min-h-svh items-center justify-center bg-background p-6 font-sans text-foreground antialiased">
        <main className="flex max-w-sm flex-col items-center gap-4 text-center">
          <h1 className="text-lg font-semibold">Something went wrong</h1>
          <p className="text-sm text-muted-foreground">
            Scout hit an unexpected error. It has been reported. Try again, and if it
            keeps happening, reload the page.
          </p>
          {error.digest ? (
            <p className="num text-xs text-muted-foreground">Ref {error.digest}</p>
          ) : null}
          <button
            type="button"
            onClick={reset}
            className="inline-flex h-8 items-center rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground hover:bg-primary/80 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            Try again
          </button>
          <p className="text-xs text-muted-foreground">
            Still stuck? Email{" "}
            <a href={`mailto:${siteConfig.supportEmail}`} className="underline underline-offset-4">
              {siteConfig.supportEmail}
            </a>
          </p>
        </main>
      </body>
    </html>
  );
}
