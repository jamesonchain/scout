import { RevealGroup, RevealItem } from "@/components/motion/reveal";
import { MORE_FEATURES } from "@/content/features";

/** The smaller capabilities, as a hairline grid. */
export function MoreFeatures() {
  return (
    <RevealGroup
      as="ul"
      className="grid grid-cols-1 gap-px overflow-hidden rounded-[10px] border bg-border sm:grid-cols-2 lg:grid-cols-3"
    >
      {MORE_FEATURES.map((feature) => (
        <li key={feature.title} className="bg-card p-6">
          <RevealItem className="flex flex-col gap-2">
            <h3 className="font-medium">{feature.title}</h3>
            <p className="text-sm text-muted-foreground text-pretty">{feature.description}</p>
          </RevealItem>
        </li>
      ))}
    </RevealGroup>
  );
}
