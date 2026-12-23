import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { routes } from "@/config/routes";
import { cn } from "@/lib/utils";

/**
 * "Back to home" for screens outside the site's header (sign in, sign up,
 * onboarding), so someone who changes their mind can leave in one tap.
 * 44px tall on touch screens.
 */
export function BackToHome({ className }: { className?: string }) {
  return (
    <Button asChild variant="ghost" className={cn("-ml-2.5 h-11 text-muted-foreground sm:h-8", className)}>
      <Link href={routes.home}>
        <ArrowLeft aria-hidden="true" />
        Back to home
      </Link>
    </Button>
  );
}
