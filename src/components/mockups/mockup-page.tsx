import { Clock, ImageIcon, MapPin, Phone, Star } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { readableTextOn, parseHex } from "@/lib/color";
import { ratingLine } from "@/lib/mockups/design";
import { isPlaceholder, type MockupContent, type MockupFacts, type MockupKind } from "@/lib/mockups/types";
import { cn } from "@/lib/utils";

/** Text the business fills in: shown in brackets with a dashed outline, so no one takes it for a real claim. */
function Fill({ text, className }: { text: string; className?: string }) {
  if (!isPlaceholder(text)) return <span className={className}>{text}</span>;
  return (
    <span className={cn("rounded border border-dashed border-current/40 px-1 italic opacity-70", className)} data-placeholder="">
      {text}
    </span>
  );
}

function Section({ id, title, children, tinted }: { id: string; title: string; children: ReactNode; tinted?: boolean }) {
  return (
    <section aria-labelledby={id} className={cn("px-6 py-12 sm:px-10", tinted && "bg-[var(--mockup-tint)]")}>
      <div className="mx-auto flex max-w-5xl flex-col gap-6">
        <h2 id={id} className="text-2xl font-semibold tracking-tight text-zinc-900">
          {title}
        </h2>
        {children}
      </div>
    </section>
  );
}

/**
 * A homepage mockup, drawn from its content and the listing's facts. The
 * same component is the public page, the editor's live preview and the
 * shape the PDF follows. Facts Scout doesn't have show as placeholders.
 */
export function MockupPage({
  kind,
  content,
  facts,
  idPrefix = "mockup",
}: {
  kind: MockupKind;
  content: MockupContent;
  facts: MockupFacts;
  /** Keeps heading ids unique when two previews are on one page. */
  idPrefix?: string;
}) {
  const primary = parseHex(content.primary);
  const style = {
    "--mockup-primary": content.primary,
    "--mockup-on-primary": primary ? readableTextOn(primary) : "#ffffff",
    "--mockup-accent": content.accent,
    "--mockup-tint": `color-mix(in srgb, ${content.accent} 22%, white)`,
  } as CSSProperties;
  const rating = ratingLine(facts);
  const shown = content.sections.filter((s) => s.enabled);
  const heading = (key: string) => `${idPrefix}-${key}`;

  const sections: Record<string, ReactNode> = {
    services: (
      <Section id={heading("services")} title={content.servicesTitle}>
        <ul className="grid gap-4 sm:grid-cols-3">
          {content.services.map((service, i) => (
            <li key={i} className="flex flex-col gap-2 rounded-xl border border-zinc-200 bg-white p-5">
              <span className="h-1.5 w-10 rounded-full bg-[var(--mockup-primary)]" aria-hidden="true" />
              <Fill text={service.title} className="font-medium text-zinc-900" />
              {service.description ? <Fill text={service.description} className="text-sm text-zinc-600" /> : null}
            </li>
          ))}
        </ul>
      </Section>
    ),
    about: (
      <Section id={heading("about")} title={`About ${facts.businessName}`} tinted>
        <p className="max-w-2xl text-zinc-700">
          <Fill text={content.about || `[A few lines about ${facts.businessName}]`} />
        </p>
      </Section>
    ),
    gallery: (
      <Section id={heading("gallery")} title="Photos">
        <div className="grid gap-4 sm:grid-cols-3">
          {facts.photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- the listing's own photo, on another host
            <img src={facts.photoUrl} alt={`${facts.businessName}, from its listing`} className="aspect-[4/3] w-full rounded-xl object-cover sm:col-span-1" />
          ) : null}
          {Array.from({ length: facts.photoUrl ? 2 : 3 }, (_, i) => (
            <div key={i} className="flex aspect-[4/3] flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-zinc-300 bg-zinc-50 text-sm italic text-zinc-500" data-placeholder="">
              <ImageIcon className="size-5" aria-hidden="true" />
              [Your photo]
            </div>
          ))}
        </div>
      </Section>
    ),
    reviews: (
      <Section id={heading("reviews")} title="What customers say" tinted>
        {rating ? (
          <p className="flex items-center gap-2 text-lg text-zinc-800">
            <Star className="size-5 fill-amber-400 text-amber-400" aria-hidden="true" />
            {rating}
          </p>
        ) : (
          <p className="text-zinc-700">
            <Fill text="[Your rating and reviews from Google]" />
          </p>
        )}
        <p className="text-sm text-zinc-600">
          <Fill text="[A few of your real reviews, in your customers' words]" />
        </p>
      </Section>
    ),
    hours: (
      <Section id={heading("hours")} title="Opening hours">
        {facts.hours ? (
          <ul className="grid max-w-md gap-1 text-zinc-700">
            {facts.hours.map((line) => (
              <li key={line} className="flex items-center gap-2">
                <Clock className="size-4 shrink-0 text-zinc-400" aria-hidden="true" />
                {line}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-zinc-700">
            <Fill text="[Your opening hours]" />
          </p>
        )}
      </Section>
    ),
    contact: (
      <Section id={heading("contact")} title="Find us" tinted>
        <div className="flex flex-col gap-2 text-zinc-700">
          <p className="flex items-center gap-2">
            <MapPin className="size-4 shrink-0 text-zinc-400" aria-hidden="true" />
            <Fill text={facts.address ?? "[Your address]"} />
          </p>
          <p className="flex items-center gap-2">
            <Phone className="size-4 shrink-0 text-zinc-400" aria-hidden="true" />
            <Fill text={facts.phone ?? "[Your phone number]"} className="num" />
          </p>
        </div>
      </Section>
    ),
  };

  return (
    <div style={style} className="force-light overflow-hidden bg-white text-zinc-900">
      <header className="flex items-center justify-between gap-4 border-b border-zinc-200 px-6 py-4 sm:px-10">
        <div className="flex min-w-0 items-center gap-3">
          {facts.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- the business's own logo, on another host
            <img src={facts.logoUrl} alt="" className="h-9 w-auto max-w-40 object-contain" />
          ) : (
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[var(--mockup-primary)] font-semibold text-[var(--mockup-on-primary)]" aria-hidden="true">
              {facts.businessName.charAt(0).toUpperCase()}
            </span>
          )}
          <span className="truncate font-semibold">{facts.businessName}</span>
        </div>
        <span className="hidden rounded-md bg-[var(--mockup-primary)] px-4 py-2 text-sm font-medium text-[var(--mockup-on-primary)] sm:inline-block">
          {content.ctaLabel}
        </span>
      </header>

      <div className="grid items-center gap-8 bg-[var(--mockup-tint)] px-6 py-14 sm:px-10 md:grid-cols-2">
        <div className="flex flex-col gap-4">
          <p className="text-sm font-medium uppercase tracking-wide text-[var(--mockup-primary)]">
            {[facts.category, facts.city].filter(Boolean).join(" · ") || facts.businessName}
          </p>
          <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
            <Fill text={content.headline} />
          </h1>
          <p className="max-w-xl text-lg text-zinc-700">
            <Fill text={content.subheadline} />
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <span className="rounded-md bg-[var(--mockup-primary)] px-5 py-3 font-medium text-[var(--mockup-on-primary)]">{content.ctaLabel}</span>
            {rating ? (
              <span className="inline-flex items-center gap-1.5 text-sm text-zinc-700">
                <Star className="size-4 fill-amber-400 text-amber-400" aria-hidden="true" />
                {rating}
              </span>
            ) : null}
          </div>
        </div>
        {facts.photoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- the listing's own photo, on another host
          <img src={facts.photoUrl} alt="" className="aspect-[4/3] w-full rounded-2xl object-cover shadow-lg" />
        ) : (
          <div className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-zinc-300 bg-white/70 text-sm italic text-zinc-500" data-placeholder="">
            <ImageIcon className="size-6" aria-hidden="true" />
            [A photo of {facts.businessName}]
          </div>
        )}
      </div>

      {shown.map((s) => (
        <div key={s.key}>{sections[s.key]}</div>
      ))}

      <footer className="border-t border-zinc-200 px-6 py-6 text-sm text-zinc-500 sm:px-10">
        {kind === "example"
          ? `Example design for ${facts.businessName}. Text in [brackets] is filled in with your real details.`
          : `A quick mockup of a new homepage for ${facts.businessName}.`}{" "}
        Made by {facts.senderStudio ? `${facts.senderName}, ${facts.senderStudio}` : facts.senderName}.
      </footer>
    </div>
  );
}
