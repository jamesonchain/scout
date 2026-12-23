import { SAMPLES, getSample } from "@/content/samples";
import { opportunityLabel } from "@/lib/score";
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
    title: `${sample.business.name.split(" - ")[0]!}: website audit`,
    score: { value: sample.opportunityScore, label: opportunityLabel(sample.opportunityScore) },
  });
}
