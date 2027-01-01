"use client";

import Link from "next/link";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { routes } from "@/config/routes";
import { useSession } from "@/lib/auth-client";
import { initials } from "@/lib/initials";
import { cn } from "@/lib/utils";

/**
 * Sign in and the free trial for visitors; "Open dashboard" and the
 * person's avatar once they are signed in. Public pages are prerendered,
 * so the session is read in the browser and visitors see the signed out
 * buttons first.
 */
export function SiteAccount({ variant, onNavigate }: { variant: "header" | "mobile-header" | "menu"; onNavigate?: () => void }) {
  const { data } = useSession();
  const user = data?.user;
  const header = variant === "header";
  const mobileHeader = variant === "mobile-header";

  if (user) {
    return (
      <div
        data-site-mobile-account={mobileHeader ? "" : undefined}
        className={cn(header ? "hidden items-center gap-2 md:flex" : mobileHeader ? "flex items-center md:hidden" : "mt-4 flex items-center gap-3")}
      >
        <Button asChild size={header || mobileHeader ? "sm" : "default"} variant="brand" className={cn(!header && "flex-1", mobileHeader && "min-h-12")}>
          <Link href={routes.overview} onClick={onNavigate}>
            Open dashboard
          </Link>
        </Button>
        {!mobileHeader ? (
          <Link
            href={routes.settingsProfile}
            onClick={onNavigate}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none md:min-h-0 md:min-w-0"
          >
            <Avatar className="size-7">
              {user.image ? <AvatarImage src={user.image} alt="" /> : null}
              <AvatarFallback className="text-[11px]">{initials(user.name, user.email)}</AvatarFallback>
            </Avatar>
            <span className="sr-only">Your profile</span>
          </Link>
        ) : null}
      </div>
    );
  }

  if (mobileHeader) {
    return (
      <Link href={routes.login} className="inline-flex min-h-12 items-center px-3 text-sm font-medium text-foreground md:hidden">
        Sign in
      </Link>
    );
  }

  return header ? (
    <>
      <Button asChild size="sm" variant="ghost" className="hidden md:inline-flex">
        <Link href={routes.login}>Sign in</Link>
      </Button>
      <Button asChild size="sm" variant="brand" className="hidden md:inline-flex">
        <Link href={routes.signup}>Start free</Link>
      </Button>
    </>
  ) : (
    <div className="mt-4 grid grid-cols-1 gap-2">
      <Button asChild variant="outline" className="min-h-14">
        <Link href={routes.login} onClick={onNavigate}>
          Sign in
        </Link>
      </Button>
      <Button asChild variant="brand" className="min-h-14">
        <Link href={routes.signup} onClick={onNavigate}>
          Start free
        </Link>
      </Button>
    </div>
  );
}
