import { ArrowUpRight } from "lucide-react";
import { Container } from "@/components/layout/container";
import { SiteHeader } from "@/components/layout/site-header";
import { ScoreBadge } from "@/components/scores/score-badge";
import { siteConfig } from "@/config/site";

const steps = [
  { n: "01", title: "Find", body: "Search a niche and a city. Scout lists local businesses that have a website." },
  { n: "02", title: "Audit", body: "Each site gets an Opportunity Score with plain English issues and fixes." },
  { n: "03", title: "Close", body: "Send a branded report, draft the pitch, track the deal to won." },
];

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col">
        <Container className="flex flex-col gap-16 py-24 sm:py-32">
          <section className="flex max-w-2xl flex-col gap-6">
            <span className="inline-flex w-fit items-center gap-2 rounded-full border px-3 py-1 text-xs text-muted-foreground">
              <span className="size-1.5 rounded-full bg-brand" aria-hidden="true" />
              In private build
            </span>
            <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
              Scout
            </h1>
            <p className="text-lg text-muted-foreground text-pretty">{siteConfig.description}</p>
          </section>

          <section aria-labelledby="how" className="flex flex-col gap-6">
            <h2 id="how" className="text-sm font-medium text-muted-foreground">
              How it works
            </h2>
            <ol className="grid gap-px overflow-hidden rounded-lg border bg-border sm:grid-cols-3">
              {steps.map((step) => (
                <li key={step.n} className="flex flex-col gap-3 bg-card p-6">
                  <span className="num text-xs text-muted-foreground">{step.n}</span>
                  <h3 className="font-medium">{step.title}</h3>
                  <p className="text-sm text-muted-foreground">{step.body}</p>
                </li>
              ))}
            </ol>
          </section>

          <section aria-labelledby="scores" className="flex flex-col gap-4">
            <h2 id="scores" className="text-sm font-medium text-muted-foreground">
              Opportunity Score
            </h2>
            <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
              <ScoreBadge score={86} kind="opportunity" /> hot lead
              <ScoreBadge score={55} kind="opportunity" /> warm lead
              <ScoreBadge score={18} kind="opportunity" /> strong site
              <a
                href="https://github.com/jamesonchain/scout"
                className="ml-auto inline-flex items-center gap-1 text-foreground underline-offset-4 hover:underline"
              >
                Follow the build <ArrowUpRight className="size-3.5" aria-hidden="true" />
              </a>
            </div>
          </section>
        </Container>
      </main>
    </>
  );
}
