import { Container } from "@/components/layout/container";
import { DemoLead } from "@/components/marketing/demo-lead";
import { SAMPLES } from "@/content/samples";
import { toDemoLead } from "@/lib/samples";

/** The interactive demo, fed by the real sample reports so visitors click through actual Scout output. */
export function DemoSection() {
  return (
    <section id="demo" aria-label="Interactive demo" className="scroll-mt-20">
      <Container size="xl" className="pb-16 sm:pb-24">
        <DemoLead leads={SAMPLES.map(toDemoLead)} />
        <p className="mt-3 text-center text-xs text-muted-foreground">
          Real businesses, scanned by Scout. Click a lead, then step through what you would see in the app.
        </p>
      </Container>
    </section>
  );
}
