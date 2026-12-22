import { CalendarDays } from "lucide-react";
import { initials } from "@/lib/initials";

type Props = {
  name: string | null;
  photoUrl: string | null;
  bookingUrl: string | null;
  businessName: string;
  primary: string;
  onPrimary: string;
};

/** The freelancer's call to action: who prepared the report and how to book them. */
export function ReportCta({ name, photoUrl, bookingUrl, businessName, primary, onPrimary }: Props) {
  const who = name ?? "The person who sent you this report";
  return (
    <section aria-labelledby="cta-heading" className="rounded-[10px] border bg-card p-6 sm:p-8">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
        {photoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- user supplied photo from any host
          <img src={photoUrl} alt="" width={64} height={64} className="size-16 shrink-0 rounded-full border object-cover" />
        ) : (
          <span
            aria-hidden="true"
            className="flex size-16 shrink-0 items-center justify-center rounded-full text-lg font-semibold"
            style={{ backgroundColor: primary, color: onPrimary }}
          >
            {initials(name, businessName)}
          </span>
        )}
        <div className="flex flex-1 flex-col gap-1">
          <h2 id="cta-heading" className="text-lg font-semibold tracking-tight text-balance">
            Want these fixed for {businessName}?
          </h2>
          <p className="text-sm text-muted-foreground text-pretty">
            {who} prepared this audit and can walk you through every fix, plus the redesign above, in a short call.
          </p>
        </div>
        {bookingUrl ? (
          <a
            href={bookingUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-md px-4 text-sm font-medium transition-opacity hover:opacity-90 focus-visible:ring-4 focus-visible:ring-black/20 focus-visible:outline-none"
            style={{ backgroundColor: primary, color: onPrimary }}
          >
            <CalendarDays className="size-4" aria-hidden="true" />
            Book a call{name ? ` with ${name.split(" ")[0]}` : ""}
          </a>
        ) : null}
      </div>
    </section>
  );
}
