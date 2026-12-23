"use client";

import { CheckCircle2, Clock } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { checkoutRecordedAction } from "@/app/(app)/settings/billing-actions";
import { HomeActions } from "@/components/navigation/home-actions";
import { Spinner } from "@/components/ui/spinner";

const POLL_MS = 2_000;
const GIVE_UP_MS = 60_000;

type Phase = "waiting" | "done" | "slow";

/**
 * Shown after returning from checkout. Credits arrive by webhook, usually
 * within seconds, so this checks until the payment is recorded and then
 * refreshes the page to show the new plan and balance.
 */
export function CheckoutReturn({ checkoutId, recorded }: { checkoutId: string; recorded: boolean }) {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>(recorded ? "done" : "waiting");

  useEffect(() => {
    if (phase !== "waiting") return;
    const started = Date.now();
    let timer: ReturnType<typeof setTimeout>;
    const check = async () => {
      const done = await checkoutRecordedAction(checkoutId).catch(() => false);
      if (done) {
        setPhase("done");
        router.refresh();
      } else if (Date.now() - started > GIVE_UP_MS) {
        setPhase("slow");
      } else {
        timer = setTimeout(check, POLL_MS);
      }
    };
    timer = setTimeout(check, POLL_MS);
    return () => clearTimeout(timer);
  }, [checkoutId, phase, router]);

  const content = {
    waiting: {
      icon: <Spinner className="size-4" />,
      text: "Payment received. Adding your leads…",
    },
    done: {
      icon: <CheckCircle2 className="size-4 text-success" aria-hidden="true" />,
      text: "Payment complete. Your leads are ready to use.",
    },
    slow: {
      icon: <Clock className="size-4 text-warning" aria-hidden="true" />,
      text: "Your payment went through, but the leads are taking longer than usual. Refresh in a minute.",
    },
  }[phase];

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-[10px] border bg-card px-4 py-3 text-sm">
      <div role="status" className="flex items-center gap-3">
        {content.icon}
        <p>{content.text}</p>
      </div>
      <HomeActions signedIn className="justify-start sm:ml-auto" />
    </div>
  );
}
