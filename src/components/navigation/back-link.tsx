"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { type MouseEvent, useEffect, useState } from "react";
import { previousEntry } from "@/lib/navigation/history-stack";
import { pageLabelFor } from "@/lib/navigation/page-labels";
import { lastUrlFor, readNavStack } from "@/lib/navigation/storage";
import { cn } from "@/lib/utils";

/** The Scout page before this one, when the browser can go back to it. */
function previousInApp(): string | null {
  const previous = previousEntry(readNavStack());
  return previous && window.history.length > 1 ? previous : null;
}

/**
 * "Back to …": returns to the previous Scout page when the visitor came from
 * one (Back keeps its scroll and filters), otherwise goes to `href`, the
 * logical parent, as last seen in this tab. With `onlyInApp`, it shows only
 * when there is a Scout page to go back to (public pages a prospect opens
 * from an email have no parent).
 */
export function BackLink({
  href,
  label,
  onlyInApp = false,
  className,
}: {
  href: string;
  label: string;
  onlyInApp?: boolean;
  className?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [target, setTarget] = useState<{ previous: string | null; fallback: string }>({ previous: null, fallback: href });

  useEffect(() => {
    // After the navigation tracker has recorded this page (it sits higher in the tree, so its effect runs later).
    const timer = window.setTimeout(() => {
      setTarget({ previous: previousInApp(), fallback: lastUrlFor(href.split("?")[0]) ?? href });
    }, 0);
    return () => window.clearTimeout(timer);
  }, [href, pathname]);

  if (onlyInApp && !target.previous) return null;
  const name = (target.previous && pageLabelFor(target.previous)) || label;

  const onClick = (event: MouseEvent<HTMLAnchorElement>) => {
    // New tab and other modified clicks keep the plain link.
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (previousInApp()) {
      event.preventDefault();
      router.back();
    }
  };

  return (
    <Link
      href={target.previous ?? target.fallback}
      onClick={onClick}
      className={cn(
        "inline-flex min-h-11 w-fit items-center md:min-h-6 gap-1.5 rounded-sm text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
        className,
      )}
    >
      <ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
      Back to {name}
    </Link>
  );
}
