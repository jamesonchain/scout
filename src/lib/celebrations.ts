/** Moments Scout celebrates once per workspace, in this browser. */
export const CELEBRATIONS = {
  "first-search": {
    title: "Your first search is done",
    body: (count: number) =>
      count === 1 ? "Scout found your first lead. Scan it to see what its website is missing." : `Scout found ${count} leads. Scan the best ones to see what their websites are missing.`,
  },
  "first-report": {
    title: "Your first report is out",
    body: () => "Scout tells you the moment your prospect opens it, so you can follow up while it's fresh.",
  },
  "first-deal-won": {
    title: "Your first deal is won",
    body: () => "That's the whole loop: found, audited, pitched and closed. Here's to the next one.",
  },
} as const;

export type CelebrationKind = keyof typeof CELEBRATIONS;

type KeyStore = Pick<Storage, "getItem" | "setItem">;

const key = (kind: CelebrationKind, workspaceId: string) => `scout:celebrated:${kind}:${workspaceId}`;

/**
 * Claims a celebration: true the first time for this kind and workspace,
 * false ever after (and when storage is unavailable, so a blocked store
 * never repeats it on every visit).
 */
export function claimCelebration(store: KeyStore | null, kind: CelebrationKind, workspaceId: string): boolean {
  if (!store) return false;
  try {
    if (store.getItem(key(kind, workspaceId))) return false;
    store.setItem(key(kind, workspaceId), new Date().toISOString());
    return true;
  } catch {
    return false;
  }
}
