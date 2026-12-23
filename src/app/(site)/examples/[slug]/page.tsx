import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Logo } from "@/components/brand/logo";
import { ExampleBadge } from "@/components/marketing/example-badge";
import { SampleCta } from "@/components/marketing/sample-cta";
import { ReportView } from "@/components/reports/report-view";
import { JsonLd } from "@/components/seo/json-ld";
import { routes } from "@/config/routes";
import { siteConfig } from "@/config/site";
import { SAMPLES, getSample } from "@/content/samples";
import { sampleAuditDate, sampleHost, sampleReportData, sampleTheme } from "@/lib/samples";
import { pageMetadata } from "@/lib/seo/metadata";
import { breadcrumbSchema } from "@/lib/seo/schema";

// The whole page depends on the slug, so there is no shared shell to prefetch.
export const instant = false;

export function generateStaticParams() {
  return SAMPLES.map((sample) => ({ slug: sample.slug }));
}

export async function generateMetadata({ params }: PageProps<"/examples/[slug]">): Promise<Metadata> {
  const sample = getSample((await params).slug);
  if (!sample) return { title: "Sample not found" };
  return pageMetadata({
    title: `Sample website audit: ${sample.business.name}`,
    description: `A real Scout report on ${sampleHost(sample)}: Opportunity Score ${sample.opportunityScore}, ${sample.issueCount} issues found, and a redesign preview in the business's own colors.`,
    path: routes.example(sample.slug),
  });
}

export default async function ExamplePage({ params }: PageProps<"/examples/[slug]">) {
  const sample = getSample((await params).slug);
  if (!sample) notFound();
  const theme = sampleTheme(sample);

  return (
    <>
      <div className="border-b bg-muted/40">
        <div className="mx-auto flex max-w-4xl flex-col gap-2 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <Link
            href={routes.examples}
            className="inline-flex w-fit items-center gap-1 text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            All sample reports
          </Link>
          <p className="flex items-start gap-2 text-muted-foreground sm:items-center">
            <ExampleBadge className="mt-0.5 sm:mt-0" />
            <span>
              A real report Scout made on {sampleAuditDate(sample)}. This is what your prospect sees.
            </span>
          </p>
        </div>
      </div>
      <ReportView
        theme={theme}
        data={sampleReportData(sample)}
        cta={<SampleCta businessName={sample.business.name} primary={theme.primary} onPrimary={theme.onPrimary} />}
        footer={
          <footer className="flex flex-col items-center gap-3 border-t px-4 py-8 text-center text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Logo variant="mark" size={18} />
              Audit by {siteConfig.name}, {sampleAuditDate(sample)}. Websites change; this is a snapshot.
            </span>
            <span className="max-w-md text-pretty">
              Own this business and want this sample taken down? Email{" "}
              <a href={`mailto:${siteConfig.supportEmail}`} className="underline underline-offset-4 hover:text-foreground">
                {siteConfig.supportEmail}
              </a>
              .
            </span>
          </footer>
        }
      />
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", path: routes.home },
          { name: "Sample reports", path: routes.examples },
          { name: sample.business.name, path: routes.example(sample.slug) },
        ])}
      />
    </>
  );
}
