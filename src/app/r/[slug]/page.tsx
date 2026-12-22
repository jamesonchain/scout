import { Download, Globe } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BeforeAfterSlider } from "@/components/reports/before-after-slider";
import { HealthRing } from "@/components/reports/health-ring";
import { ReportCta } from "@/components/reports/report-cta";
import { ReportFooter } from "@/components/reports/report-footer";
import { ReportIssues } from "@/components/reports/report-issues";
import { ReportViewBeacon } from "@/components/reports/report-view-beacon";
import { ScanWatcher } from "@/components/scans/scan-watcher";
import { CategoryBars } from "@/components/scores/category-bars";
import { routes } from "@/config/routes";
import { possessive } from "@/lib/possessive";
import { siteHealthScore } from "@/lib/reports/health";
import { isReportSlug } from "@/lib/reports/slug";
import { resolveReportTheme } from "@/lib/reports/theme";
import { getPublicReport } from "@/server/reports/queries";
import { rescuePendingPreview } from "@/server/reports/rescue";

// A shared link renders fresh on every request; there is no static shell worth showing.
export const instant = false;

async function loadReport(params: PageProps<"/r/[slug]">["params"]) {
  const { slug } = await params;
  if (!isReportSlug(slug)) return null;
  return getPublicReport(slug);
}

export async function generateMetadata({ params }: PageProps<"/r/[slug]">): Promise<Metadata> {
  const report = await loadReport(params);
  return {
    title: { absolute: report ? report.title : "Report not found" },
    description: report ? `A website audit and redesign preview for ${report.business.name}.` : undefined,
    robots: { index: false, follow: false },
  };
}

function Section({ id, label, title, children }: { id: string; label: string; title: string; children: React.ReactNode }) {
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

export default async function ReportPage({ params }: PageProps<"/r/[slug]">) {
  const report = await loadReport(params);
  if (!report) notFound();

  const theme = resolveReportTheme(report.theme);
  const health = siteHealthScore(report.scan.categoryScores);
  const pending = report.previewStatus === "pending";
  if (pending) await rescuePendingPreview(report.id);

  const hostname = report.business.website ? new URL(report.business.website).hostname.replace(/^www\./, "") : null;
  const auditedOn = (report.scan.completedAt ?? report.createdAt).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
  const urgent = report.issues.filter((i) => i.severity === "critical" || i.severity === "high").length;
  const showPreview = report.previewStatus === "ready" && report.redesignImageUrl && report.scan.desktopUrl;
  const agencyName = report.cta.name ?? report.agency.name;
  // White label: the call to action wears the agency's color; the rest stays in the prospect's brand.
  const ctaTheme =
    report.whiteLabel && report.agency.brandColor ? resolveReportTheme({ primary: report.agency.brandColor }) : theme;

  return (
    <div
      className="force-light flex min-h-full flex-1 flex-col"
      style={{ "--report-primary": theme.primary } as React.CSSProperties}
    >
      <header className="border-b">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            {theme.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- prospect logo from any host
              <img src={theme.logoUrl} alt={report.business.name} className="h-8 w-auto max-w-40 object-contain" />
            ) : (
              <span className="truncate font-semibold tracking-tight">{report.business.name}</span>
            )}
          </div>
          <a
            href={routes.reportPdf(report.slug)}
            className="inline-flex h-9 items-center gap-2 rounded-md border px-3 text-sm font-medium transition-colors hover:bg-muted focus-visible:ring-4 focus-visible:ring-ring/30 focus-visible:outline-none"
          >
            <Download className="size-4" aria-hidden="true" />
            <span>
              Download <span className="sr-only sm:not-sr-only">PDF</span>
            </span>
          </a>
        </div>
        <div className="h-0.5" style={{ backgroundColor: theme.primary }} />
      </header>

      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-16 px-4 py-12 sm:px-6 sm:py-16">
        <section className="flex flex-col gap-4">
          <p className="text-sm text-muted-foreground">Website audit · {auditedOn}</p>
          <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
            How {possessive(report.business.name)} website is doing
          </h1>
          <p className="max-w-2xl text-lg text-muted-foreground text-pretty">
            We checked speed, mobile layout, search basics, contact options and more.{" "}
            {report.issueCount === 0
              ? "The site passed every check."
              : `We found ${report.issueCount} ${report.issueCount === 1 ? "issue" : "issues"}${
                  urgent > 0 ? `, and ${urgent} of the most important ones are costing you visitors today` : ""
                }.`}
          </p>
          {hostname ? (
            <a
              href={report.scan.url}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="inline-flex w-fit items-center gap-1.5 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            >
              <Globe className="size-4" aria-hidden="true" />
              {hostname}
            </a>
          ) : null}
        </section>

        {health !== null ? (
          <Section id="score" label="Score" title="Overall website health">
            <div className="grid gap-8 rounded-[10px] border bg-card p-6 sm:grid-cols-[auto_1fr] sm:items-center sm:p-8">
              <HealthRing score={health} className="mx-auto sm:mx-0" />
              <CategoryBars scores={report.scan.categoryScores} />
            </div>
          </Section>
        ) : null}

        {report.scan.desktopUrl || report.scan.mobileUrl ? (
          <Section id="today" label="Today" title="How the site looks right now">
            <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-start">
              {report.scan.desktopUrl ? (
                <figure className="flex flex-col gap-2">
                  {/* eslint-disable-next-line @next/next/no-img-element -- stored screenshot */}
                  <img
                    src={report.scan.desktopUrl}
                    alt={`${report.business.name} homepage on a desktop screen`}
                    className="w-full rounded-[10px] border object-cover object-top"
                    style={{ aspectRatio: 1440 / 900 }}
                  />
                  <figcaption className="text-xs text-muted-foreground">Desktop</figcaption>
                </figure>
              ) : null}
              {report.scan.mobileUrl ? (
                <figure className="mx-auto flex w-44 flex-col gap-2 sm:mx-0">
                  {/* eslint-disable-next-line @next/next/no-img-element -- stored screenshot */}
                  <img
                    src={report.scan.mobileUrl}
                    alt={`${report.business.name} homepage on a phone`}
                    className="w-full rounded-[10px] border object-cover object-top"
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
            <BeforeAfterSlider
              beforeSrc={report.scan.desktopUrl!}
              afterSrc={report.redesignImageUrl!}
              accent={theme.primary}
            />
          </Section>
        ) : pending ? (
          <Section id="redesign" label="Redesign" title="What the homepage could look like">
            <div
              className="flex aspect-[16/10] w-full animate-pulse items-center justify-center rounded-[10px] border motion-reduce:animate-none"
              style={{ backgroundColor: theme.tint }}
            >
              <p className="text-sm text-muted-foreground">The redesign preview is being drawn. It appears here in a moment.</p>
            </div>
          </Section>
        ) : null}

        {report.issues.length > 0 ? (
          <Section id="issues" label="Findings" title="What to fix first">
            <ReportIssues issues={report.issues} accent={theme.primary} />
            {report.issueCount > report.issues.length ? (
              <p className="text-sm text-muted-foreground">
                Plus {report.issueCount - report.issues.length} smaller{" "}
                {report.issueCount - report.issues.length === 1 ? "issue" : "issues"}, covered in the full review.
              </p>
            ) : null}
          </Section>
        ) : null}

        <ReportCta
          name={report.cta.name}
          photoUrl={report.cta.photoUrl}
          bookingUrl={report.cta.bookingUrl}
          businessName={report.business.name}
          primary={ctaTheme.primary}
          onPrimary={ctaTheme.onPrimary}
        />
      </main>

      <ReportFooter
        whiteLabel={report.whiteLabel}
        watermark={report.watermark}
        agencyName={agencyName}
        agencyLogoUrl={report.agency.logoUrl}
        generatedAt={report.createdAt}
      />
      <ReportViewBeacon slug={report.slug} />
      <ScanWatcher active={pending} />
    </div>
  );
}
