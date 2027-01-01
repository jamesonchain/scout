import { Container } from "@/components/layout/container";
import { DemoLead } from "@/components/marketing/demo-lead";
import { Reveal } from "@/components/motion/reveal";
import { SAMPLES } from "@/content/samples";
import { toDemoLead } from "@/lib/samples";

/** The interactive demo, fed by the real sample reports so visitors click through actual Scout output. */
export function DemoSection() {
  return (
    <section id="demo" aria-labelledby="demo-heading" className="scroll-mt-20">
      <Container className="pb-16 md:pb-24">
        <h2 id="demo-heading" className="sr-only">
          Interactive demo
        </h2>
        <Reveal>
          <div className="relative isolate overflow-x-clip">
            {/* In season: a soft red and green glow behind the card, and a thin gradient edge on it. */}
            <span aria-hidden="true" className="season-only season-demo-glow pointer-events-none absolute inset-0 -z-10 rounded-lg" />
            <DemoLead leads={SAMPLES.map(toDemoLead)} />
            <span aria-hidden="true" className="season-only season-demo-edge pointer-events-none absolute inset-0 rounded-lg" />
          </div>
          <p className="mt-3 text-center text-xs text-muted-foreground">
            Real businesses, scanned by Scout. Click a lead, then step through what you would see in the app.
          </p>
        </Reveal>
      </Container>
    </section>
  );
}
