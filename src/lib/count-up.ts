/** Ease out cubic: quick at first, settling gently on the final value. */
export function easeOutCubic(t: number): number {
  const clamped = Math.min(1, Math.max(0, t));
  return 1 - (1 - clamped) ** 3;
}

/** The whole number to show `elapsed` ms into counting from 0 up to `target`. */
export function countUpValue(target: number, elapsed: number, duration: number): number {
  if (duration <= 0) return target;
  return Math.round(target * easeOutCubic(elapsed / duration));
}

/**
 * The value to show `elapsed` ms into moving from `from` to `to`, rounded
 * to a multiple of `step` (100 for whole dollars in cents) and never past
 * `to`, so a count always lands exactly on the real value.
 */
export function tweenValue(from: number, to: number, elapsed: number, duration: number, step = 1): number {
  if (duration <= 0 || elapsed >= duration) return to;
  const raw = from + (to - from) * easeOutCubic(elapsed / duration);
  const rounded = Math.round(raw / step) * step;
  return to >= from ? Math.min(rounded, to) : Math.max(rounded, to);
}
