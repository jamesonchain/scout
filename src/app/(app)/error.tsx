"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";
import { ErrorState } from "@/components/states/error-state";

/** Error boundary for app pages; keeps the sidebar and top bar usable. */
export default function AppError({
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
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <ErrorState
        title="This page failed to load"
        description="It has been reported. Try again, or use the sidebar to go somewhere else."
        onRetry={reset}
      />
    </div>
  );
}
