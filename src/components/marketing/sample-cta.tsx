import { ArrowRight, CalendarDays } from "lucide-react";
import Link from "next/link";
import { routes } from "@/config/routes";

type Props = { businessName: string; primary: string; onPrimary: string };

/**
 * Stands in for the freelancer's call to action on a sample report. On a
 * real report this shows the sender's name, photo and booking link.
 */
export function SampleCta({ businessName, primary, onPrimary }: Props) {
  return (
    <section aria-labelledby="cta-heading" className="rounded-[10px] border border-dashed bg-card p-6 sm:p-8">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
        <span
          aria-hidden="true"
          className="flex size-16 shrink-0 items-center justify-center rounded-full"
          style={{ backgroundColor: primary, color: onPrimary }}
        >
          <CalendarDays className="size-6" />
        </span>
        <div className="flex flex-1 flex-col gap-1">
          <h2 id="cta-heading" className="text-lg font-semibold tracking-tight text-balance">
            Your call to action goes here
          </h2>
          <p className="text-sm text-muted-foreground text-pretty">
            On a report you send, {businessName} would see your name, photo and a button to book a call with you.
          </p>
        </div>
        <Link
          href={routes.signup}
          className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-md px-4 text-sm font-medium transition-opacity hover:opacity-90 focus-visible:ring-4 focus-visible:ring-black/20 focus-visible:outline-none"
          style={{ backgroundColor: primary, color: onPrimary }}
        >
          Make your own report
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
