import type { Metadata } from "next";
import { WifiOff } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { RetryButton } from "@/components/pwa/retry-button";

export const metadata: Metadata = { title: "You're offline", robots: { index: false, follow: false } };

/** Shown by the service worker when a page can't load without a connection. */
export default function OfflinePage() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 px-6 py-24 text-center">
      <Logo size={32} />
      <div className="flex flex-col items-center gap-2">
        <WifiOff aria-hidden className="size-5 text-muted-foreground" />
        <h1 className="text-2xl font-semibold tracking-tight">You&rsquo;re offline</h1>
        <p className="max-w-sm text-sm text-muted-foreground">
          Scout needs a connection to load your leads and reports. Check your internet and try again.
        </p>
      </div>
      <RetryButton />
    </main>
  );
}
