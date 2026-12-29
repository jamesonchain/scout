import { CalendarClock, CheckCircle2, Mail } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Logo } from "@/components/brand/logo";
import { BackLink } from "@/components/navigation/back-link";
import { AcceptForm } from "@/components/proposals/accept-form";
import { ViewBeacon } from "@/components/tracking/view-beacon";
import { routes } from "@/config/routes";
import { formatCurrency } from "@/lib/quotes/currency";
import { initials } from "@/lib/initials";
import { effectiveStatus } from "@/lib/proposals/status";
import { isReportSlug } from "@/lib/reports/slug";
import { resolveReportTheme } from "@/lib/reports/theme";
import { getPublicProposal } from "@/server/proposals/queries";

// A shared link renders fresh on every request.
export const instant = false;

const longDate = new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", year: "numeric" });

async function load(params: PageProps<"/p/[slug]">["params"]) {
  const { slug } = await params;
  return isReportSlug(slug) ? getPublicProposal(slug) : null;
}

export async function generateMetadata({ params }: PageProps<"/p/[slug]">): Promise<Metadata> {
  const data = await load(params);
  return {
    title: { absolute: data ? data.proposal.title : "Proposal not found" },
    description: data ? `A proposal for ${data.business.name} from ${data.sender.name}.` : undefined,
    robots: { index: false, follow: false },
  };
}

export default async function PublicProposalPage({ params }: PageProps<"/p/[slug]">) {
  const data = await load(params);
  if (!data) notFound();

  const { proposal, business, sender } = data;
  const status = effectiveStatus(proposal, new Date());
  const brandColor = data.whiteLabel ? data.workspace.brandColor : null;
  const theme = resolveReportTheme(brandColor ? { primary: brandColor } : null);
  const total = formatCurrency(proposal.totalCents, proposal.currency);
  const logo = data.whiteLabel ? data.workspace.logoUrl : null;

  return (
    <div
      className="force-light flex min-h-dvh flex-col bg-background text-foreground"
      style={
        {
          "--proposal-primary": theme.primary,
          "--proposal-on-primary": theme.onPrimary,
          "--proposal-tint": theme.tint,
        } as React.CSSProperties
      }
    >
      {/* Only for someone who opened the proposal from inside Scout; the client sees nothing here. */}
      <div className="mx-auto w-full max-w-3xl px-6 pt-3 empty:hidden">
        <BackLink href={routes.pipeline} label="Pipeline" onlyInApp />
      </div>
      <header className="border-b">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-3">
            {logo ? (
              // eslint-disable-next-line @next/next/no-img-element -- agency logo from any host
              <img src={logo} alt={sender.studio} className="h-8 w-auto max-w-40 object-contain" />
            ) : sender.photoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- sender photo from any host
              <img src={sender.photoUrl} alt="" className="size-9 rounded-full object-cover" />
            ) : (
              <span
                className="flex size-9 items-center justify-center rounded-full text-sm font-semibold"
                style={{ background: theme.primary, color: theme.onPrimary }}
                aria-hidden="true"
              >
                {initials(sender.name, sender.studio)}
              </span>
            )}
            <div className="flex flex-col">
              <span className="text-sm font-medium">{sender.name}</span>
              {sender.studio !== sender.name ? (
                <span className="text-xs text-muted-foreground">{sender.studio}</span>
              ) : null}
            </div>
          </div>
          {proposal.sentAt ? (
            <span className="text-xs text-muted-foreground">Sent {longDate.format(proposal.sentAt)}</span>
          ) : null}
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-12 px-6 py-12">
        <section className="flex flex-col gap-4">
          <p className="text-xs font-medium tracking-wide uppercase" style={{ color: theme.primary }}>
            Proposal for {business.name}
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">{proposal.title}</h1>
          {proposal.summary ? (
            <p className="text-lg leading-8 whitespace-pre-line text-muted-foreground">{proposal.summary}</p>
          ) : null}
        </section>

        <section aria-labelledby="scope" className="flex flex-col gap-4">
          <h2 id="scope" className="text-lg font-semibold">
            Scope and price
          </h2>
          <table className="w-full border-collapse text-sm">
            <thead className="sr-only">
              <tr>
                <th scope="col">Item</th>
                <th scope="col">Price</th>
              </tr>
            </thead>
            <tbody>
              {proposal.scopeItems.map((item, i) => (
                <tr key={i} className="border-t align-top">
                  <td className="py-4 pr-6">
                    <p className="font-medium">{item.title}</p>
                    {item.description ? (
                      <p className="mt-1 leading-6 text-muted-foreground">{item.description}</p>
                    ) : null}
                  </td>
                  <td className="num py-4 text-right whitespace-nowrap">
                    {item.priceCents > 0 ? formatCurrency(item.priceCents, proposal.currency) : "Included"}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-foreground">
                <th scope="row" className="py-4 text-left font-semibold">
                  Total
                </th>
                <td className="num py-4 text-right text-xl font-semibold">{total}</td>
              </tr>
            </tfoot>
          </table>
        </section>

        {proposal.timeline ? (
          <section aria-labelledby="timeline" className="flex flex-col gap-2">
            <h2 id="timeline" className="text-lg font-semibold">
              Timeline
            </h2>
            <p className="leading-7 whitespace-pre-line text-muted-foreground">{proposal.timeline}</p>
          </section>
        ) : null}

        {proposal.terms ? (
          <section aria-labelledby="terms" className="flex flex-col gap-2">
            <h2 id="terms" className="text-lg font-semibold">
              Terms
            </h2>
            <p className="text-sm leading-7 whitespace-pre-line text-muted-foreground">{proposal.terms}</p>
          </section>
        ) : null}

        <section
          aria-labelledby="accept"
          className="flex flex-col gap-4 rounded-xl border p-6"
          style={{ background: theme.tint }}
        >
          <h2 id="accept" className="text-lg font-semibold">
            {status === "accepted" ? "Accepted" : status === "expired" ? "This proposal has expired" : "Ready to go ahead?"}
          </h2>
          {status === "accepted" ? (
            <p className="flex items-start gap-2 text-sm">
              <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />
              <span>
                Accepted by {proposal.acceptedByName}
                {proposal.acceptedAt ? ` on ${longDate.format(proposal.acceptedAt)}` : ""}. {sender.name} has been told
                and will be in touch to get started.
              </span>
            </p>
          ) : status === "expired" || status === "declined" ? (
            <p className="text-sm text-muted-foreground">
              Ask {sender.name} for an updated proposal
              {sender.email ? (
                <>
                  {" "}
                  at{" "}
                  <a href={`mailto:${sender.email}`} className="underline underline-offset-4">
                    {sender.email}
                  </a>
                </>
              ) : null}
              .
            </p>
          ) : (
            <>
              {proposal.expiresAt ? (
                <p className="flex items-center gap-2 text-sm text-muted-foreground">
                  <CalendarClock className="size-4" aria-hidden="true" />
                  Open until {longDate.format(proposal.expiresAt)}
                </p>
              ) : null}
              <AcceptForm slug={proposal.slug} total={total} senderName={sender.name} />
            </>
          )}
        </section>

        {sender.email || sender.bookingUrl ? (
          <p className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
            Questions first?
            {sender.email ? (
              <a href={`mailto:${sender.email}`} className="inline-flex items-center gap-1 text-foreground underline-offset-4 hover:underline">
                <Mail className="size-4" aria-hidden="true" />
                Email {sender.name.split(/\s+/)[0]}
              </a>
            ) : null}
            {sender.bookingUrl ? (
              <a
                href={sender.bookingUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-foreground underline-offset-4 hover:underline"
              >
                Book a call
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            ) : null}
          </p>
        ) : null}
      </main>

      {data.whiteLabel ? null : (
        <footer className="border-t py-6 text-center text-xs text-muted-foreground">
          <Link href="/" target="_blank" className="inline-flex items-center gap-1.5 hover:text-foreground">
            {data.watermark ? "Made with" : "Sent with"} <Logo size={13} />
          </Link>
        </footer>
      )}

      {status === "sent" ? <ViewBeacon url={`/api/p/${encodeURIComponent(proposal.slug)}/view`} /> : null}
    </div>
  );
}
