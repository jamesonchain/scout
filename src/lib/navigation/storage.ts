import { type NavStack, parseStack } from "./history-stack";

/** Per tab, so each tab has its own trail. */
const STACK_KEY = "scout:nav";
const LAST_KEY = "scout:last:";

/** sessionStorage, or null where it is blocked (private modes, sandboxed frames). */
function storage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.sessionStorage;
  } catch {
    return null;
  }
}

export function readNavStack(): NavStack | null {
  return parseStack(storage()?.getItem(STACK_KEY) ?? null);
}

export function writeNavStack(stack: NavStack): void {
  try {
    storage()?.setItem(STACK_KEY, JSON.stringify(stack));
  } catch {
    // Storage full or blocked: back controls fall back to the parent page.
  }
}

/** Remembers the last URL (with its filters) seen for a path. */
export function rememberUrl(path: string, url: string): void {
  try {
    storage()?.setItem(`${LAST_KEY}${path}`, url);
  } catch {
    // Ignore: the plain parent link still works.
  }
}

/** The last URL seen for a path in this tab, filters included. */
export function lastUrlFor(path: string): string | null {
  return storage()?.getItem(`${LAST_KEY}${path}`) ?? null;
}
