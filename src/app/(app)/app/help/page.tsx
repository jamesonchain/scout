import type { Metadata } from "next";
import Link from "next/link";
import { GuideBrowser } from "@/components/guide/guide-browser";
import { GuideSteps } from "@/components/guide/guide-steps";
import { ReplayTourButton } from "@/components/guide/first-run-tour";
import { Container } from "@/components/layout/container";
import { PageHeader } from "@/components/layout/page-header";
import { FaqList } from "@/components/marketing/faq-list";
import { routes } from "@/config/routes";
import { siteConfig } from "@/config/site";
import { GUIDE_FAQ, GUIDE_SECTIONS } from "@/content/guide";

export const metadata: Metadata = { title: "How it works" };

const PUBLIC_LINKS = [
  { label: "Home", href: routes.home },
  { label: "Pricing", href: routes.pricing },
  { label: "How it works on the website", href: routes.howItWorks },
  { label: "What's new", href: routes.changelog },
  { label: "Cold email rules", href: routes.helpArticle("cold-email") },
];

/** The guide inside the app: the same content as /how-it-works, with search and the tour. */
export default function AppHelpPage() {
  return (
    <Container size="xl" className="flex flex-col gap-10 py-8">
      <PageHeader
        title="How it works"
        description="Every part of Scout in plain words: what it is for, when to use it and where to try it."
        actions={<ReplayTourButton />}
      />
      <GuideSteps />
      <GuideBrowser sections={GUIDE_SECTIONS} />
      <section aria-labelledby="help-faq" className="flex max-w-3xl flex-col gap-4">
        <h2 id="help-faq" className="text-lg font-semibold tracking-tight">
          Common questions
        </h2>
        <FaqList items={GUIDE_FAQ} schema={false} />
      </section>
      <section aria-labelledby="help-more" className="flex max-w-3xl flex-col gap-3 border-t pt-8">
        <h2 id="help-more" className="text-lg font-semibold tracking-tight">
          Still stuck?
        </h2>
        <p className="text-sm text-muted-foreground">
          Email{" "}
          <a href={`mailto:${siteConfig.supportEmail}`} className="font-medium text-foreground underline underline-offset-4">
            {siteConfig.supportEmail}
          </a>{" "}
          and a person will answer.
        </p>
        <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
          {PUBLIC_LINKS.map((link) => (
            <li key={link.href}>
              <Link href={link.href} className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </Container>
  );
}
