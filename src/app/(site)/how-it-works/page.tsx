import Link from "next/link";
import { GuideSectionView } from "@/components/guide/guide-section";
import { GuideSteps } from "@/components/guide/guide-steps";
import { Container } from "@/components/layout/container";
import { CtaBand } from "@/components/marketing/cta-band";
import { FaqList } from "@/components/marketing/faq-list";
import { HowItWorks } from "@/components/marketing/how-it-works";
import { SectionHeading } from "@/components/marketing/section-heading";
import { PageTrail } from "@/components/navigation/page-trail";
import { JsonLd } from "@/components/seo/json-ld";
import { routes } from "@/config/routes";
import { siteConfig } from "@/config/site";
import { GUIDE_FAQ, GUIDE_SECTIONS } from "@/content/guide";
import { pageMetadata } from "@/lib/seo/metadata";
import { breadcrumbSchema } from "@/lib/seo/schema";

export const metadata = pageMetadata({
  title: "How Scout works",
  description:
    "Search, scan, contact, pitch, track and win: every part of Scout explained in plain words, from the Opportunity Score and contacts to templates, the pipeline and credits.",
  path: routes.howItWorks,
});

export default function HowItWorksPage() {
  return (
    <>
      <Container className="flex flex-col gap-10 py-16 sm:py-24">
        <PageTrail
          back={{ href: routes.home, label: "Home" }}
          crumbs={[{ label: "Home", href: routes.home }, { label: "How it works" }]}
        />
        <SectionHeading
          as="h1"
          id="how-heading"
          eyebrow="How it works"
          title="From a search to a signed client"
          description="Scout finds local businesses that need a better website, shows you what is wrong, tells you how to reach them and gives you the words to pitch. Here is every part, in plain words."
        />
        <GuideSteps />
      </Container>

      <HowItWorks headingId="how-story-heading" />

      <Container className="flex flex-col gap-20 border-t py-16 sm:gap-24 sm:py-24">
        {GUIDE_SECTIONS.map((section, index) => (
          <GuideSectionView key={section.id} section={section} priority={index === 0} />
        ))}
      </Container>

      <Container size="md" className="flex flex-col gap-8 pb-16 sm:pb-24">
        <SectionHeading id="faq" title="Common questions" />
        <FaqList items={GUIDE_FAQ} />
        <p className="text-sm text-muted-foreground">
          Something else? Email{" "}
          <a href={`mailto:${siteConfig.supportEmail}`} className="font-medium text-foreground underline underline-offset-4">
            {siteConfig.supportEmail}
          </a>{" "}
          or read the{" "}
          <Link href={routes.helpArticle("cold-email")} className="font-medium text-foreground underline underline-offset-4">
            cold email guide
          </Link>
          .
        </p>
      </Container>

      <CtaBand />
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", path: routes.home },
          { name: "How it works", path: routes.howItWorks },
        ])}
      />
    </>
  );
}
