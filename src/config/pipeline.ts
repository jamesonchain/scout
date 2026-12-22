/** Default pipeline stages created for every new workspace, in order. */
export const DEFAULT_PIPELINE_STAGES = [
  { key: "new", name: "New", kind: "open" },
  { key: "contacted", name: "Contacted", kind: "open" },
  { key: "replied", name: "Replied", kind: "open" },
  { key: "meeting", name: "Meeting", kind: "open" },
  { key: "proposal", name: "Proposal", kind: "open" },
  { key: "won", name: "Won", kind: "won" },
  { key: "lost", name: "Lost", kind: "lost" },
] as const satisfies ReadonlyArray<{ key: string; name: string; kind: "open" | "won" | "lost" }>;

export type PipelineStageKey = (typeof DEFAULT_PIPELINE_STAGES)[number]["key"];
