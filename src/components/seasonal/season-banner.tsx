import { Gift } from "lucide-react";
import Link from "next/link";
import { routes } from "@/config/routes";
import { cn } from "@/lib/utils";
import { DismissSeasonBanner } from "./dismiss-season-banner";

/**
 * A slim Christmas bar at the very top of the site and the app, in season
 * only, until it is dismissed. Shown or hidden by CSS from the page script,
 * before the first paint, so the page never jumps.
 */
export function SeasonBanner({ className }: { className?: string }) {
  return (
    <div
      role="region"
      aria-label="Season's greetings"
      className={cn(
        // Deep red to deep green in both themes: white text stays above 8:1 on every part of it.
        "season-only season-banner relative isolate overflow-hidden bg-[linear-gradient(90deg,#991B1B_0%,#7F1D1D_45%,#450A0A_64%,#0F3B21_78%,#166534_100%)] text-white",
        className,
      )}
    >
      <span aria-hidden="true" className="season-sparkle pointer-events-none absolute inset-0 -z-10" />
      <div className="mx-auto flex min-h-9 max-w-7xl items-center justify-center gap-2 py-1.5 pr-11 pl-4 text-center text-sm">
        <Gift className="size-3.5 shrink-0 text-[#FDE68A]" aria-hidden="true" />
        <p className="text-pretty">
          Merry Christmas from Scout. Start 2027 with a full pipeline.{" "}
          <Link
            href={routes.pricing}
            className="font-medium whitespace-nowrap underline decoration-white/60 underline-offset-2 hover:decoration-white hover:decoration-2 focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
          >
            See pricing
          </Link>
        </p>
      </div>
      <DismissSeasonBanner />
    </div>
  );
}
