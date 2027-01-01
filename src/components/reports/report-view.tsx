import { Globe } from "lucide-react";
import type { ReactNode } from "react";
import { BeforeAfterSlider } from "@/components/reports/before-after-slider";
import { HealthRing } from "@/components/reports/health-ring";
import { ReportIssues } from "@/components/reports/report-issues";
import { CategoryBars } from "@/components/scores/category-bars";
import type { CategoryScores, IssueCategory, IssueSeverity } from "@/db/schema";
import { possessive } from "@/lib/possessive";
import { websiteHealth } from "@/lib/scores/website-health";
import { pagesCheckedLine } from "@/lib/reports/pages-checked";
import type { ResolvedTheme } from "@/lib/reports/theme";

export type ReportViewData = {
  businessName: string;
  /** The page that was scanned. */
  scanUrl: string;
  website: string | null;
  auditedOn: Date;
  /** Paths Scout read for the findings, homepage first. */
  pagesChecked: string[];
  categoryScores: CategoryScores;
  issues: { id: string; category: IssueCategory; severity: IssueSeverity; title: string; description: string; fix: string }[];
  issueCount: number;
  desktopUrl: string | null;
  mobileUrl: string | null;
  redesignImageUrl: string | null;
  previewStatus: "pending" | "ready" | "failed";
};

type Props = {
  data: ReportViewData;
  theme: ResolvedTheme;
  /** Shown at the right of the header, such as the PDF download. */
  headerAction?: ReactNode;
  /** The call to action under the findings. */
  cta: ReactNode;
  footer: ReactNode;
  /** Extra notes under the header, such as a sample disclaimer. */
  notice?: ReactNode;
};

function Section({ id, label, title, children }: { id: string; label: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <p className="text-xs font-medium tracking-wide text-[var(--report-primary)] uppercase">{label}</p>
        <h2 id={id} className="text-2xl font-semibold tracking-tight text-balance">
          {title}
        </h2>
      </div>
      {children}
    </section>
  );
}

/**
 * The audit report a prospect reads: score, screenshots, redesign preview
 * and findings, in the prospect's brand color. Shared by shared links
 * (/r/[slug]) and the sample reports on the marketing site.
 */
export function ReportView({ data, theme, headerAction, cta, footer, notice }: Props) {
  const health = websiteHealth(data.categoryScores);
  const pending = data.previewStatus === "pending";
  const hostname = data.website ? new URL(data.website).hostname.replace(/^www\./, "") : null;
  const auditedOn = data.auditedOn.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
  const urgent = data.issues.filter((i) => i.severity === "critical" || i.severity === "high").length;
  const showPreview = data.previewStatus === "ready" && data.redesignImageUrl && data.desktopUrl;

  return (
    <div
      data-report-view=""
      className="force-light flex min-h-full flex-1 flex-col"
      style={{ "--report-primary": theme.primary } as React.CSSProperties}
    >
      <header className="border-b">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            {theme.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- prospect logo from any host
              <img src={theme.logoUrl} alt={data.businessName} className="h-8 w-auto max-w-40 object-contain" />
            ) : (
              <span className="truncate font-semibold tracking-tight">{data.businessName}</span>
            )}
          </div>
          {headerAction}
        </div>
        <div className="h-0.5" style={{ backgroundColor: theme.primary }} />
      </header>

      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-16 px-5 py-8 sm:px-6 sm:py-16">
        <section className="flex flex-col gap-4">
          {notice}
          <p className="text-sm text-muted-foreground">Website audit · {auditedOn}</p>
          <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
            How {possessive(data.businessName)} website is doing
          </h1>
          <p className="max-w-2xl text-lg text-muted-foreground text-pretty">
            We checked speed, mobile layout, search basics, contact options and more.{" "}
            {data.issueCount === 0
              ? "The site passed every check."
              : `We found ${data.issueCount} ${data.issueCount === 1 ? "issue" : "issues"}${
                  urgent > 0 ? `, and ${urgent} of the most important ones are costing you visitors today` : ""
                }.`}
          </p>
          {hostname ? (
            <a
              href={data.scanUrl}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="inline-flex w-fit items-center gap-1.5 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            >
              <Globe className="size-4" aria-hidden="true" />
              {hostname}
            </a>
          ) : null}
          <p className="text-sm text-muted-foreground">{pagesCheckedLine(data.pagesChecked)}</p>
        </section>

        {health !== null ? (
          <Section id="score" label="Score" title="Overall website health">
            <div className="grid gap-8 rounded-lg border bg-card p-6 sm:grid-cols-[auto_1fr] sm:items-center sm:p-8">
              <HealthRing score={health} className="mx-auto sm:mx-0" />
              <CategoryBars scores={data.categoryScores} />
            </div>
          </Section>
        ) : null}

        {data.desktopUrl || data.mobileUrl ? (
          <Section id="today" label="Today" title="How the site looks right now">
            <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-start">
              {data.desktopUrl ? (
                <figure className="flex flex-col gap-2">
                  {/* eslint-disable-next-line @next/next/no-img-element -- stored screenshot */}
                  <img
                    src={data.desktopUrl}
                    alt={`${data.businessName} homepage on a desktop screen`}
                    width={1440}
                    height={900}
                    loading="lazy"
                    decoding="async"
                    className="h-auto w-full rounded-lg border object-cover object-top"
                    style={{ aspectRatio: 1440 / 900 }}
                  />
                  <figcaption className="text-xs text-muted-foreground">Desktop</figcaption>
                </figure>
              ) : null}
              {data.mobileUrl ? (
                <figure className="flex w-full flex-col gap-2 sm:w-44">
                  {/* eslint-disable-next-line @next/next/no-img-element -- stored screenshot */}
                  <img
                    src={data.mobileUrl}
                    alt={`${data.businessName} homepage on a phone`}
                    width={390}
                    height={844}
                    loading="lazy"
                    decoding="async"
                    className="h-auto w-full rounded-lg border object-cover object-top"
                    style={{ aspectRatio: 390 / 844 }}
                  />
                  <figcaption className="text-xs text-muted-foreground">Phone</figcaption>
                </figure>
              ) : null}
            </div>
          </Section>
        ) : null}

        {showPreview ? (
          <Section id="redesign" label="Redesign" title="What the homepage could look like">
            <p className="-mt-2 max-w-2xl text-muted-foreground text-pretty">
              A first look at a faster, clearer homepage in your own colors, built around the services you already offer.
              Drag the handle to compare.
            </p>
            <BeforeAfterSlider beforeSrc={data.desktopUrl!} afterSrc={data.redesignImageUrl!} accent={theme.primary} />
          </Section>
        ) : pending ? (
          <Section id="redesign" label="Redesign" title="What the homepage could look like">
            <div
              className="flex aspect-[16/10] w-full animate-pulse items-center justify-center rounded-lg border motion-reduce:animate-none"
              style={{ backgroundColor: theme.tint }}
            >
              <p className="text-sm text-muted-foreground">The redesign preview is being drawn. It appears here in a moment.</p>
            </div>
          </Section>
        ) : null}

        {data.issues.length > 0 ? (
          <Section id="issues" label="Findings" title="What to fix first">
            <ReportIssues issues={data.issues} accent={theme.primary} />
            {data.issueCount > data.issues.length ? (
              <p className="text-sm text-muted-foreground">
                Plus {data.issueCount - data.issues.length} smaller{" "}
                {data.issueCount - data.issues.length === 1 ? "issue" : "issues"}, covered in the full review.
              </p>
            ) : null}
          </Section>
        ) : null}

        {cta}
      </main>

      {footer}
    </div>
  );
}
