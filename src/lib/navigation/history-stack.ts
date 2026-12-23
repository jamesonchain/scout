/**
 * A mirror of this tab's history inside Scout, so a back control knows
 * whether the page before this one was a Scout page (go back to it, with
 * its scroll and filters) or not (go to the logical parent instead).
 */
export type NavStack = { entries: string[]; index: number };

/** How the URL changed: a first load or reload, a link, an in-place update, or Back/Forward. */
export type NavKind = "load" | "push" | "replace" | "pop";

const MAX_ENTRIES = 50;

export function emptyStack(url: string): NavStack {
  return { entries: [url], index: 0 };
}

/** The stack after the tab moved to `url`. */
export function recordNavigation(stack: NavStack | null, url: string, kind: NavKind): NavStack {
  if (!stack || stack.entries.length === 0) return emptyStack(url);
  const current = stack.entries[stack.index];

  switch (kind) {
    case "load":
      // A reload keeps its place; anything else starts a fresh trail.
      return current === url ? stack : emptyStack(url);
    case "replace":
      return { entries: stack.entries.map((e, i) => (i === stack.index ? url : e)), index: stack.index };
    case "push": {
      if (current === url) return stack;
      const entries = [...stack.entries.slice(0, stack.index + 1), url].slice(-MAX_ENTRIES);
      return { entries, index: entries.length - 1 };
    }
    case "pop":
      if (stack.entries[stack.index - 1] === url) return { ...stack, index: stack.index - 1 };
      if (stack.entries[stack.index + 1] === url) return { ...stack, index: stack.index + 1 };
      return emptyStack(url);
  }
}

/** The Scout page before this one in the tab's history, if there is one. */
export function previousEntry(stack: NavStack | null): string | null {
  if (!stack || stack.index < 1) return null;
  return stack.entries[stack.index - 1] ?? null;
}

/** Same page path, different query: an in-place update such as a filter change. */
export function samePath(a: string, b: string): boolean {
  return a.split("?")[0] === b.split("?")[0];
}

/** Parses a stored stack, tolerating anything a user or an old version left behind. */
export function parseStack(value: string | null): NavStack | null {
  if (!value) return null;
  try {
    const parsed: unknown = JSON.parse(value);
    if (
      typeof parsed === "object" &&
      parsed !== null &&
      Array.isArray((parsed as NavStack).entries) &&
      (parsed as NavStack).entries.every((e) => typeof e === "string") &&
      Number.isInteger((parsed as NavStack).index) &&
      (parsed as NavStack).index >= 0 &&
      (parsed as NavStack).index < (parsed as NavStack).entries.length
    ) {
      return parsed as NavStack;
    }
  } catch {
    // Fall through: start over.
  }
  return null;
}
