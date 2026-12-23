/** "2026-12-23" → "December 23, 2026", read as a calendar date so time zones cannot shift it. */
export function formatPostDate(isoDate: string): string {
  return new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${isoDate}T00:00:00Z`));
}
