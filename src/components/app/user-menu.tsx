"use client";

import { BookOpen, Coins, Home, Loader2, LogOut, Monitor, Moon, Snowflake, Sparkles, Sun, Tag } from "lucide-react";
import { useTheme } from "next-themes";
import Link from "next/link";
import { useState } from "react";
import { useSnowSetting } from "@/components/seasonal/snow-toggle";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { routes } from "@/config/routes";
import { useIsMobile } from "@/hooks/use-mobile";
import { creditMeter } from "@/lib/credits";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import { signOutNow } from "@/lib/sign-out";
import { initials } from "@/lib/initials";

/** The public site, one click away from inside the app. */
const PUBLIC_LINKS = [
  { label: "Home", href: routes.home, icon: Home },
  { label: "Pricing", href: routes.pricing, icon: Tag },
  { label: "How it works", href: routes.howItWorks, icon: BookOpen },
  { label: "What's new", href: routes.changelog, icon: Sparkles },
];

/**
 * The account menu. On phones it also holds what the slim header leaves
 * out: lead credits with their meter, the theme and, in season, the snow.
 */
export function UserMenu({
  user,
  credits,
}: {
  user: { name: string; email: string; image?: string | null };
  credits?: { balance: number; granted: number };
}) {
  const [signingOut, setSigningOut] = useState(false);
  const isMobile = useIsMobile();
  const { theme, setTheme } = useTheme();
  const [snow, toggleSnow] = useSnowSetting();

  function handleSignOut(event: Event) {
    // Keep the menu open so the spinner shows until /login arrives.
    event.preventDefault();
    if (signingOut) return;
    setSigningOut(true);
    signOutNow();
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="rounded-full max-md:size-11">
          <Avatar className="size-7">
            {user.image ? <AvatarImage src={user.image} alt="" /> : null}
            <AvatarFallback className="text-[11px]">{initials(user.name, user.email)}</AvatarFallback>
          </Avatar>
          {/* Visible initials lead the name, as WCAG 2.5.3 asks. */}
          <span className="sr-only">Account menu</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-56">
        <DropdownMenuLabel className="flex flex-col gap-0.5 font-normal">
          <span className="truncate text-sm font-medium">{user.name || user.email}</span>
          <span className="truncate text-xs text-muted-foreground">{user.email}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {isMobile && credits ? <PhoneSettings credits={credits} theme={theme} setTheme={setTheme} snow={snow} toggleSnow={toggleSnow} /> : null}
        {PUBLIC_LINKS.map(({ label, href, icon: Icon }) => (
          <DropdownMenuItem key={href} asChild>
            <Link href={href}>
              <Icon aria-hidden="true" /> {label}
            </Link>
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={handleSignOut} aria-disabled={signingOut || undefined}>
          {signingOut ? <Loader2 className="animate-spin" aria-hidden="true" /> : <LogOut />}
          {signingOut ? "Signing out…" : "Sign out"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Credits, theme and snow, which the phone header has no room for. */
function PhoneSettings({
  credits,
  theme,
  setTheme,
  snow,
  toggleSnow,
}: {
  credits: { balance: number; granted: number };
  theme: string | undefined;
  setTheme: (theme: string) => void;
  snow: boolean;
  toggleSnow: () => void;
}) {
  const { ratio, level } = creditMeter(credits.balance, credits.granted);
  const label = level === "empty" ? "No lead credits left" : `${formatNumber(credits.balance)} of ${formatNumber(credits.granted)} lead credits left`;
  return (
    <>
      <DropdownMenuItem asChild>
        <Link href={routes.settingsBilling} className="flex-col items-stretch gap-1.5">
          <span className="flex items-center gap-2">
            <Coins
              className={cn(level === "empty" ? "text-danger" : level === "low" ? "text-warning" : "text-muted-foreground")}
              aria-hidden="true"
            />
            <span className="flex-1">Lead credits</span>
            <span className="num font-medium">{formatNumber(Math.max(0, credits.balance))}</span>
          </span>
          <span
            role="meter"
            aria-label="Lead credits"
            aria-valuemin={0}
            aria-valuemax={credits.granted}
            aria-valuenow={Math.max(0, credits.balance)}
            aria-valuetext={label}
            className="block h-1.5 overflow-hidden rounded-full bg-muted"
          >
            <span
              className={cn("block h-full rounded-full", level === "empty" ? "bg-danger" : level === "low" ? "bg-warning" : "bg-brand")}
              style={{ width: `${Math.round(ratio * 100)}%` }}
            />
          </span>
        </Link>
      </DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">Theme</DropdownMenuLabel>
      <DropdownMenuRadioGroup value={theme} onValueChange={setTheme}>
        <DropdownMenuRadioItem value="light">
          <Sun aria-hidden="true" /> Light
        </DropdownMenuRadioItem>
        <DropdownMenuRadioItem value="dark">
          <Moon aria-hidden="true" /> Dark
        </DropdownMenuRadioItem>
        <DropdownMenuRadioItem value="system">
          <Monitor aria-hidden="true" /> System
        </DropdownMenuRadioItem>
      </DropdownMenuRadioGroup>
      <DropdownMenuCheckboxItem className="season-only" checked={snow} onCheckedChange={toggleSnow} onSelect={(e) => e.preventDefault()}>
        <Snowflake aria-hidden="true" /> Falling snow
      </DropdownMenuCheckboxItem>
      <DropdownMenuSeparator />
    </>
  );
}
