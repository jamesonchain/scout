"use client";

import { Home, LayoutDashboard } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { routes } from "@/config/routes";
import { useSession } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

/**
 * "Go home" always, plus "Go to dashboard" for someone signed in. Used where a
 * visitor can land with nowhere obvious to go: 404, error pages and the end
 * of a checkout. Pass `signedIn` when the page already knows, which skips the
 * session check. Buttons are 44px tall on touch screens.
 */
export function HomeActions({ signedIn, className }: { signedIn?: boolean; className?: string }) {
  const session = useSession();
  const showDashboard = signedIn ?? Boolean(session.data?.user);
  return (
    <div className={cn("flex flex-wrap items-center justify-center gap-2", className)}>
      <Button asChild variant="outline" className="h-11 sm:h-8">
        <Link href={routes.home}>
          <Home aria-hidden="true" />
          Go home
        </Link>
      </Button>
      {showDashboard ? (
        <Button asChild variant="outline" className="h-11 sm:h-8">
          <Link href={routes.overview}>
            <LayoutDashboard aria-hidden="true" />
            Go to dashboard
          </Link>
        </Button>
      ) : null}
    </div>
  );
}
