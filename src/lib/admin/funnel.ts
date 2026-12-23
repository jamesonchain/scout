export type FunnelCounts = {
  signedUp: number;
  onboarded: number;
  searched: number;
  unlockedLead: number;
  createdReport: number;
  reportViewed: number;
  paid: number;
};

export type FunnelStep = {
  key: keyof FunnelCounts;
  label: string;
  count: number;
  /** Share of sign ups that reached this step, 0 to 1. */
  ofSignups: number;
  /** Share of the previous step that reached this one, 0 to 1. */
  ofPrevious: number;
};

const STEPS: { key: keyof FunnelCounts; label: string }[] = [
  { key: "signedUp", label: "Signed up" },
  { key: "onboarded", label: "Finished onboarding" },
  { key: "searched", label: "Ran a search" },
  { key: "unlockedLead", label: "Unlocked a lead" },
  { key: "createdReport", label: "Created a report" },
  { key: "reportViewed", label: "Report opened by a prospect" },
  { key: "paid", label: "Paid" },
];

function ratio(part: number, whole: number): number {
  return whole > 0 ? part / whole : 0;
}

/** The conversion funnel in order, with each step's rate from sign up and from the step before. */
export function funnelSteps(counts: FunnelCounts): FunnelStep[] {
  return STEPS.map((step, index) => {
    const count = counts[step.key];
    const previous = index === 0 ? count : counts[STEPS[index - 1]!.key];
    return { ...step, count, ofSignups: ratio(count, counts.signedUp), ofPrevious: ratio(count, previous) };
  });
}
