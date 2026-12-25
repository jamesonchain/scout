"use client";

import { Check, PartyPopper } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { ConfettiBurst } from "@/components/billing/confetti-burst";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { MERCHANT_OF_RECORD } from "@/config/billing";
import type { PlanWelcome } from "@/content/plan-welcome";

/**
 * Celebrates a purchase when the buyer comes back from checkout and the
 * payment is recorded: what the plan includes and the two best first
 * steps. Closing it clears the checkout from the address, so a refresh
 * doesn't show it again.
 */
export function PurchaseWelcome({ welcome, credits, balance }: { welcome: PlanWelcome; credits: number; balance: number }) {
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(true);
  const n = (value: number) => value.toLocaleString("en-US");

  function close(next: boolean) {
    if (next) return;
    setOpen(false);
    router.replace(pathname, { scroll: false });
  }

  return (
    <Dialog open={open} onOpenChange={close}>
      {open ? <ConfettiBurst /> : null}
      <DialogContent
        className="gap-6 sm:max-w-lg"
        // Focus the dialog itself, so screen readers start at its title and no button opens with a focus ring.
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          (event.currentTarget as HTMLElement | null)?.focus();
        }}
      >
        <DialogHeader className="items-center gap-3 text-center sm:text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-brand-subtle text-brand-text ring-1 ring-brand/30">
            <PartyPopper className="size-6" aria-hidden="true" />
          </span>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-text">Payment confirmed</p>
          {/* In the Christmas season only; the page script shows it before the first paint. */}
          <p className="season-only -mt-1 text-sm font-medium text-festive">Merry Christmas, and thank you</p>
          <DialogTitle className="text-xl font-semibold tracking-tight text-balance">{welcome.title}</DialogTitle>
          <DialogDescription className="text-pretty">
            {welcome.intro} {n(credits)} lead credits just arrived, so you have <span className="num font-medium text-foreground">{n(balance)}</span> to use.
          </DialogDescription>
        </DialogHeader>
        <ul className="flex flex-col gap-3 rounded-[10px] border bg-muted/40 p-4" aria-label="What's included">
          {welcome.benefits.map((benefit) => (
            <li key={benefit.title} className="flex gap-3 text-sm">
              <Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />
              <span>
                <span className="font-medium">{benefit.title}</span>
                <span className="block text-muted-foreground">{benefit.detail}</span>
              </span>
            </li>
          ))}
        </ul>
        <p className="-mt-2 text-center text-xs text-muted-foreground">
          We&apos;ve emailed you a welcome. {MERCHANT_OF_RECORD} emails your receipt, and receipts are on this page too.
        </p>
        <DialogFooter className="gap-2 sm:justify-between">
          <Button asChild variant="outline">
            <Link href={welcome.steps[1].href}>{welcome.steps[1].label}</Link>
          </Button>
          <Button asChild>
            <Link href={welcome.steps[0].href}>{welcome.steps[0].label}</Link>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
