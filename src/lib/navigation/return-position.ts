/**
 * Where a list was when the user left it: the window's scroll, any inner
 * scrollers (marked with data-return-scroll), the item they opened (marked
 * with data-return-id) and state the list keeps outside the URL, such as
 * folded sections. Kept per tab in sessionStorage, one entry per list.
 */
export type ReturnSnapshot = {
  /** The list's path and query when it was left; it's only restored onto the same view. */
  path: string;
  search: string;
  /** Next's id for this visit to the page. Back and forward keep it; a fresh visit gets a new one. */
  visit: string;
  y: number;
  /** Inner scrollers by name: [scrollLeft, scrollTop]. */
  scrollers: Record<string, [number, number]>;
  itemId: string | null;
  extra: unknown;
  at: number;
};

const KEY = "scout:return:";
/** Older than this, a return lands at the top: the list has likely changed a lot. */
export const RETURN_TTL_MS = 6 * 60 * 60 * 1000;

function storage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.sessionStorage;
  } catch {
    return null;
  }
}

export function writeReturnSnapshot(list: string, snapshot: ReturnSnapshot): void {
  try {
    storage()?.setItem(`${KEY}${list}`, JSON.stringify(snapshot));
  } catch {
    // Storage full or blocked: the list opens at the top, as before.
  }
}

export function readReturnSnapshot(list: string): ReturnSnapshot | null {
  const raw = storage()?.getItem(`${KEY}${list}`);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<ReturnSnapshot>;
    if (typeof parsed.path !== "string" || typeof parsed.visit !== "string" || typeof parsed.y !== "number") return null;
    return {
      path: parsed.path,
      search: typeof parsed.search === "string" ? parsed.search : "",
      visit: parsed.visit,
      y: parsed.y,
      scrollers: parsed.scrollers && typeof parsed.scrollers === "object" ? parsed.scrollers : {},
      itemId: typeof parsed.itemId === "string" ? parsed.itemId : null,
      extra: parsed.extra ?? null,
      at: typeof parsed.at === "number" ? parsed.at : 0,
    };
  } catch {
    return null;
  }
}

/**
 * The page a Back (or forward) went to, noted when it started. Next.js
 * sometimes finishes a Back with a full page load (when the page's cached
 * data was cleared while the user was away), which starts a new visit; this
 * note still says the user came back.
 */
const POP_KEY = "scout:popped";
/** A full page load after Back can take a few seconds on a cold server. */
export const POP_WINDOW_MS = 20_000;

export function notePop(url: string, at: number): void {
  try {
    storage()?.setItem(POP_KEY, JSON.stringify({ url, at }));
  } catch {
    // Storage blocked: a Back that reloads the page lands at the top.
  }
}

export function clearPop(): void {
  try {
    storage()?.removeItem(POP_KEY);
  } catch {
    // Nothing to clear.
  }
}

/** Whether the latest Back went to this URL, recently. */
export function poppedTo(url: string, now: number): boolean {
  try {
    const raw = storage()?.getItem(POP_KEY);
    const note = raw ? (JSON.parse(raw) as { url?: unknown; at?: unknown }) : null;
    return Boolean(note && note.url === url && typeof note.at === "number" && now - note.at >= 0 && now - note.at <= POP_WINDOW_MS);
  } catch {
    return false;
  }
}

/**
 * Whether to put the list back where it was: the user came back (Back, a
 * swipe back, or the Back to link, which goes back in history) to the same
 * view, recently. Coming back is either the same visit, which Next.js keeps
 * for back and forward, or a Back that ended in a full page load. Opening
 * the list fresh, from the sidebar or a link, is a new visit and starts at
 * the top.
 *
 * `firstSinceLoad`: the first time this list shows since the page loaded.
 * Every page load numbers its visits from the start, so a visit id saved
 * before a load can match one after it by chance; then only a noted Back
 * (or the browser's own back or forward load) counts.
 */
export function shouldRestore(
  snapshot: ReturnSnapshot | null,
  here: { path: string; search: string; visit: string },
  now: number,
  came: { firstSinceLoad: boolean; popped: boolean; loadedByHistory: boolean },
): snapshot is ReturnSnapshot {
  if (!snapshot) return false;
  const returned = came.popped || (came.firstSinceLoad ? came.loadedByHistory : snapshot.visit === here.visit);
  return (
    returned &&
    snapshot.path === here.path &&
    normalizeSearch(snapshot.search) === normalizeSearch(here.search) &&
    now - snapshot.at <= RETURN_TTL_MS
  );
}

const normalizeSearch = (search: string) => search.replace(/^\?/, "");

/** An in-app link that leaves this page (not a new tab, a download or a link to the same page). */
export function leavesPage(anchor: HTMLAnchorElement, event: MouseEvent, here: { origin: string; path: string }): boolean {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return false;
  if (anchor.target && anchor.target !== "_self") return false;
  if (anchor.hasAttribute("download")) return false;
  let url: URL;
  try {
    url = new URL(anchor.href, here.origin);
  } catch {
    return false;
  }
  return url.origin === here.origin && url.pathname !== here.path;
}
