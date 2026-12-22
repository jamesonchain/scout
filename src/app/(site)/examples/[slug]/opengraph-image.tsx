import { SAMPLES, getSample } from "@/content/samples";
import { opportunityLabel } from "@/lib/score";
import { sampleHost } from "@/lib/samples";
import { OG_CONTENT_TYPE, OG_SIZE, ogImage } from "@/lib/seo/og-image";

export const alt = "A real Scout website audit";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export function generateStaticParams() {
  return SAMPLES.map((sample) => ({ slug: sample.slug }));
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const sample = getSample((await params).slug) ?? SAMPLES[0]!;
  return ogImage({
    eyebrow: "Sample report",
    title: sample.business.name.split(" - ")[0]!,
    description: `${sampleHost(sample)} · ${sample.issueCount} issues found`,
    score: { value: sample.opportunityScore, label: opportunityLabel(sample.opportunityScore) },
  });
}
