import type { LeadRow } from "./types";

/** One search on the Leads page, with the leads listed under it. */
export type SearchGroup<T> = {
  /** The search id, or "none:<day>" for leads no search links to any more. */
  key: string;
  searchId: string | null;
  niche: string | null;
  location: string | null;
  /** ISO timestamp the search ran (or the lead was added, without a search). */
  at: string;
  /** "14:05" in the visitor's time zone. */
  time: string;
  items: T[];
  /** How many of these leads earlier searches found too. */
  alsoFoundEarlier: number;
};

/** One day on the Leads page: "Today", "Yesterday" or "Tuesday, 23 December 2026". */
export type DayGroup<T> = {
  /** YYYY-MM-DD in the visitor's time zone. */
  key: string;
  label: string;
  searches: SearchGroup<T>[];
  count: number;
};

export type GroupOptions = { now: Date; timeZone: string };

const dayFormatters = new Map<string, Intl.DateTimeFormat>();
const timeFormatters = new Map<string, Intl.DateTimeFormat>();

/** The calendar day of `at` in `timeZone`, as YYYY-MM-DD. */
export function dayKey(at: Date | string, timeZone: string): string {
  let format = dayFormatters.get(timeZone);
  if (!format) {
    format = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" });
    dayFormatters.set(timeZone, format);
  }
  return format.format(typeof at === "string" ? new Date(at) : at);
}

/** The clock time of `at` in `timeZone`, 24 hour: "09:30". */
export function timeOfDay(at: string, timeZone: string): string {
  let format = timeFormatters.get(timeZone);
  if (!format) {
    format = new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
    timeFormatters.set(timeZone, format);
  }
  return format.format(new Date(at));
}

/** "Today", "Yesterday", or the full date: "Tuesday, 23 December 2026". */
export function dayLabel(key: string, { now, timeZone }: GroupOptions): string {
  const today = dayKey(now, timeZone);
  if (key === today) return "Today";
  const yesterday = dayKey(new Date(Date.parse(`${today}T12:00:00Z`) - 86_400_000), "UTC");
  if (key === yesterday) return "Yesterday";
  const date = new Date(`${key}T12:00:00Z`);
  const part = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", ...options }).format(date);
  return `${part({ weekday: "long" })}, ${part({ day: "numeric" })} ${part({ month: "long" })} ${part({ year: "numeric" })}`;
}

/**
 * Groups leads by the day and the search that found them, for the Leads
 * page. Each lead is listed once, under the latest search that found it
 * (foundBy is latest first); leads no search links to any more are grouped
 * by the day they were added. Days and searches run newest first; leads keep
 * the order they came in, so the table's sort applies inside each search.
 */
export function groupLeadsBySearch<T>(items: T[], lead: (item: T) => LeadRow, options: GroupOptions): DayGroup<T>[] {
  const searches = new Map<string, SearchGroup<T>>();
  for (const item of items) {
    const row = lead(item);
    const latest = row.foundBy[0] ?? null;
    const at = latest?.searchedAt ?? row.createdAt;
    const key = latest ? latest.searchId : `none:${dayKey(at, options.timeZone)}`;
    let group = searches.get(key);
    if (!group) {
      group = {
        key,
        searchId: latest?.searchId ?? null,
        niche: latest?.niche ?? null,
        location: latest?.location ?? null,
        at,
        time: timeOfDay(at, options.timeZone),
        items: [],
        alsoFoundEarlier: 0,
      };
      searches.set(key, group);
    }
    group.items.push(item);
    if (row.foundBy.length > 1) group.alsoFoundEarlier += 1;
  }

  const days = new Map<string, DayGroup<T>>();
  const ordered = [...searches.values()].sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  for (const search of ordered) {
    const key = dayKey(search.at, options.timeZone);
    let day = days.get(key);
    if (!day) {
      day = { key, label: dayLabel(key, options), searches: [], count: 0 };
      days.set(key, day);
    }
    day.searches.push(search);
    day.count += search.items.length;
  }
  return [...days.values()];
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** The muted count beside a day header: "3 searches · 61 leads". */
export function dayCountLabel(day: Pick<DayGroup<unknown>, "searches" | "count">): string {
  return `${plural(day.searches.length, "search", "searches")} · ${plural(day.count, "lead", "leads")}`;
}
