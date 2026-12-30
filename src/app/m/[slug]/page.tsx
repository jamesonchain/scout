import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MockupPage } from "@/components/mockups/mockup-page";
import { BackLink } from "@/components/navigation/back-link";
import { routes } from "@/config/routes";
import { isReportSlug } from "@/lib/reports/slug";
import { getPublicMockup } from "@/server/mockups/mockups";

// A shared link renders fresh on every request, so tweaks show at once.
export const instant = false;

async function load(params: PageProps<"/m/[slug]">["params"]) {
  const { slug } = await params;
  return isReportSlug(slug) ? getPublicMockup(slug) : null;
}

export async function generateMetadata({ params }: PageProps<"/m/[slug]">): Promise<Metadata> {
  const mockup = await load(params);
  return {
    title: { absolute: mockup ? `${mockup.facts.businessName}: homepage mockup` : "Mockup not found" },
    description: mockup ? `A quick homepage mockup for ${mockup.facts.businessName}, by ${mockup.facts.senderName}.` : undefined,
    robots: { index: false, follow: false },
  };
}

/** A mockup homepage a prospect opens from a link. Not indexed. */
export default async function PublicMockupPage({ params }: PageProps<"/m/[slug]">) {
  const mockup = await load(params);
  if (!mockup) notFound();
  return (
    <div className="force-light min-h-dvh bg-zinc-100 text-zinc-900">
      <div className="mx-auto w-full max-w-6xl px-4 pt-3 empty:hidden">
        <BackLink href={routes.leadMockup(mockup.leadId)} label="Mockup" onlyInApp />
      </div>
      <p className="mx-auto max-w-6xl px-4 py-3 text-center text-sm text-zinc-600">
        {mockup.kind === "example" ? "Example design" : "Homepage mockup"} for <span className="font-medium text-zinc-900">{mockup.facts.businessName}</span>{" "}
        by {mockup.facts.senderName}. Not a live website.{" "}
        <a href={routes.mockupPdf(mockup.slug)} className="underline underline-offset-2">
          Download as PDF
        </a>
      </p>
      <main className="mx-auto max-w-6xl px-4 pb-10">
        <div className="overflow-hidden rounded-xl border border-zinc-200 shadow-sm">
          <MockupPage kind={mockup.kind} content={mockup.content} facts={mockup.facts} />
        </div>
      </main>
    </div>
  );
}
