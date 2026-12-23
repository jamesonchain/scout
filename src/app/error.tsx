"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";
import { HomeActions } from "@/components/navigation/home-actions";
import { ErrorState } from "@/components/states/error-state";

/** Route-level error boundary: reports to Sentry and offers a retry. */
export default function Error({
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
    <main className="flex flex-1 items-center justify-center p-6">
      <ErrorState
        className="w-full max-w-md"
        title="This page failed to load"
        description="It has been reported. Try again, and if it keeps happening, reload the page."
        onRetry={reset}
        actions={<HomeActions />}
      />
    </main>
  );
}
