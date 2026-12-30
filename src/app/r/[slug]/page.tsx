import { Download } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/navigation/back-link";
import { ReportCta } from "@/components/reports/report-cta";
import { ReportFooter } from "@/components/reports/report-footer";
import { ReportView } from "@/components/reports/report-view";
import { ReportViewBeacon } from "@/components/reports/report-view-beacon";
import { ScanWatcher } from "@/components/scans/scan-watcher";
import { routes } from "@/config/routes";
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

export default async function ReportPage({ params }: PageProps<"/r/[slug]">) {
  const report = await loadReport(params);
  if (!report) notFound();

  const theme = resolveReportTheme(report.theme);
  const pending = report.previewStatus === "pending";
  if (pending) await rescuePendingPreview(report.id);

  const agencyName = report.cta.name ?? report.agency.name;
  // White label: the call to action wears the agency's color; the rest stays in the prospect's brand.
  const ctaTheme =
    report.whiteLabel && report.agency.brandColor ? resolveReportTheme({ primary: report.agency.brandColor }) : theme;

  return (
    <>
      {/* Only for someone who opened the report from inside Scout; a prospect sees nothing here. */}
      <div className="mx-auto w-full max-w-4xl px-4 pt-3 empty:hidden sm:px-6">
        <BackLink href={routes.leads} label="Leads" onlyInApp />
      </div>
      <ReportView
        theme={theme}
        data={{
          businessName: report.business.name,
          scanUrl: report.scan.url,
          website: report.business.website,
          auditedOn: report.scan.completedAt ?? report.createdAt,
          pagesChecked: report.scan.pagesChecked,
          categoryScores: report.scan.categoryScores,
          issues: report.issues,
          issueCount: report.issueCount,
          desktopUrl: report.scan.desktopUrl,
          mobileUrl: report.scan.mobileUrl,
          redesignImageUrl: report.redesignImageUrl,
          previewStatus: report.previewStatus,
        }}
        headerAction={
          <a
            href={routes.reportPdf(report.slug)}
            className="inline-flex h-9 items-center gap-2 rounded-md border px-3 text-sm font-medium transition-colors hover:bg-muted focus-visible:ring-4 focus-visible:ring-ring/30 focus-visible:outline-none"
          >
            <Download className="size-4" aria-hidden="true" />
            <span>
              Download <span className="sr-only sm:not-sr-only">PDF</span>
            </span>
          </a>
        }
        cta={
          <ReportCta
            name={report.cta.name}
            photoUrl={report.cta.photoUrl}
            bookingUrl={report.cta.bookingUrl}
            businessName={report.business.name}
            primary={ctaTheme.primary}
            onPrimary={ctaTheme.onPrimary}
          />
        }
        footer={
          <ReportFooter
            whiteLabel={report.whiteLabel}
            watermark={report.watermark}
            agencyName={agencyName}
            agencyLogoUrl={report.agency.logoUrl}
            generatedAt={report.createdAt}
          />
        }
      />
      <ReportViewBeacon slug={report.slug} />
      <ScanWatcher active={pending} />
    </>
  );
}
