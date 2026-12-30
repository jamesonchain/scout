/** Pipeline stages that mean the lead wrote back and is talking. */
const INTERESTED_STAGES = new Set(["replied", "meeting", "proposal"]);
/** Outreach log results that mean the same. */
const INTERESTED_STATUSES = new Set(["replied", "meeting_booked"]);

/**
 * Whether a lead has shown interest: its deal is in Replied (or later, short
 * of Won or Lost), or the outreach log records a reply or a meeting. Only
 * then does Scout promote making a mockup; before that it stays in the
 * lead page's menu.
 */
export function showsInterest(input: { stageKey: string | null; stageKind?: "open" | "won" | "lost" | null; log: { status: string }[] }): boolean {
  if (input.stageKind === "won" || input.stageKind === "lost") return false;
  if (input.stageKey && INTERESTED_STAGES.has(input.stageKey)) return true;
  return input.log.some((entry) => INTERESTED_STATUSES.has(entry.status));
}

/** What the lead page and the pipeline card offer for the mockup. */
export type MockupStep = "create" | "share" | "shared" | null;

/**
 * create: interested and no mockup yet. share: made but not shared. shared:
 * sent, so the next step is a proposal. null: nothing to promote.
 */
export function mockupStep(interested: boolean, mockup: { sharedAt: Date | null } | null): MockupStep {
  if (!interested) return null;
  if (!mockup) return "create";
  return mockup.sharedAt ? "shared" : "share";
}
