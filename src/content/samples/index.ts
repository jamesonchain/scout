import heieckSupply from "./heieck-supply-sacramento.json";
import paulCalderDental from "./paul-calder-dental-leeds.json";
import shedevrDessert from "./shedevr-dessert-elegance-cafe-patisserie-portland.json";
import southwoodGarden from "./southwood-home-and-garden-tulsa.json";
import type { SampleReport } from "./types";

/**
 * Real reports Scout produced on real public business websites, captured with
 * `pnpm samples:capture`. Highest Opportunity Score first.
 */
export const SAMPLES: readonly SampleReport[] = (
  [heieckSupply, shedevrDessert, paulCalderDental, southwoodGarden] as SampleReport[]
).toSorted((a, b) => b.opportunityScore - a.opportunityScore);

export function getSample(slug: string): SampleReport | undefined {
  return SAMPLES.find((sample) => sample.slug === slug);
}

/** The sample the home page demo walks through. */
export const DEMO_SAMPLE: SampleReport = SAMPLES[0]!;

export type { SampleReport } from "./types";
