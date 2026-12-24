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
export function SiteAccount({ variant, onNavigate }: { variant: "header" | "menu"; onNavigate?: () => void }) {
  const { data } = useSession();
  const user = data?.user;
  const header = variant === "header";

  if (user) {
    return (
      <div className={cn(header ? "hidden items-center gap-2 md:flex" : "mt-4 flex items-center gap-3")}>
        <Button asChild size={header ? "sm" : "default"} variant="brand" className={cn(!header && "flex-1")}>
          <Link href={routes.overview} onClick={onNavigate}>
            Open dashboard
          </Link>
        </Button>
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
      </div>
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
    <div className="mt-4 grid grid-cols-2 gap-2">
      <Button asChild variant="outline">
        <Link href={routes.login} onClick={onNavigate}>
          Sign in
        </Link>
      </Button>
      <Button asChild variant="brand">
        <Link href={routes.signup} onClick={onNavigate}>
          Start free
        </Link>
      </Button>
    </div>
  );
}
