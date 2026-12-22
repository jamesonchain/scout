/**
 * Next step dates are calendar days. They are stored as noon UTC on that
 * day, so the day is the same in every timezone from UTC-11 to UTC+11.
 */
export function dateInputToDate(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T12:00:00.000Z`);
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value ? null : date;
}

/** A stored next step date → the value for an `<input type="date">`. */
export function dateToDateInput(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export type DueState = "overdue" | "today" | "soon" | "later";

const DAY_MS = 24 * 60 * 60 * 1000;
const dayNumber = (date: Date) => Math.floor(date.getTime() / DAY_MS);

/** How urgent a next step is, by calendar day (UTC). Soon means within 3 days. */
export function dueState(nextStepAt: Date, now: Date): DueState {
  const diff = dayNumber(nextStepAt) - dayNumber(now);
  if (diff < 0) return "overdue";
  if (diff === 0) return "today";
  if (diff <= 3) return "soon";
  return "later";
}

/** A reminder goes out once, from the start of the due day (UTC). */
export function reminderDue(nextStepAt: Date, reminderSentAt: Date | null, now: Date): boolean {
  if (reminderSentAt) return false;
  return dayNumber(now) >= dayNumber(nextStepAt);
}
