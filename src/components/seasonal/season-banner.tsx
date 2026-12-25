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
      className={cn("season-only season-banner relative border-b border-festive/20 bg-festive-subtle text-foreground", className)}
    >
      <div className="mx-auto flex min-h-9 max-w-7xl items-center justify-center gap-2 py-1.5 pr-11 pl-4 text-center text-sm">
        <Gift className="size-3.5 shrink-0 text-festive" aria-hidden="true" />
        <p className="text-pretty">
          Merry Christmas from Scout. Start 2027 with a full pipeline.{" "}
          <Link href={routes.pricing} className="font-medium whitespace-nowrap underline underline-offset-2 hover:text-festive">
            See pricing
          </Link>
        </p>
      </div>
      <DismissSeasonBanner />
    </div>
  );
}
