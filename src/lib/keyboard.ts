/** True when the key event comes from somewhere the user is typing. */
export function isTypingTarget(target: EventTarget | null): boolean {
  if (!target || typeof (target as HTMLElement).tagName !== "string") return false;
  const el = target as HTMLElement;
  const tag = el.tagName.toLowerCase();
  return tag === "input" || tag === "textarea" || tag === "select" || el.isContentEditable === true;
}

/**
 * Matches two-key sequences such as "g" then "o". Returns the matched
 * sequence's value when `key` completes one started within `windowMs`.
 */
export function createSequenceMatcher<T>(sequences: Array<{ keys: [string, string]; value: T }>, windowMs = 1000) {
  let first: { key: string; at: number } | null = null;
  return (key: string, now: number): T | null => {
    const k = key.toLowerCase();
    if (first && now - first.at <= windowMs) {
      const hit = sequences.find((s) => s.keys[0] === first!.key && s.keys[1] === k);
      first = null;
      if (hit) return hit.value;
    }
    first = sequences.some((s) => s.keys[0] === k) ? { key: k, at: now } : null;
    return null;
  };
}
