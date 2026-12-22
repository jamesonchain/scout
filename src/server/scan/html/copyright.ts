const COPYRIGHT =
  /(?:©|&copy;|&#169;|\(c\)|copyright)\s*(?:&nbsp;|\s)*(\d{4})(?:\s*(?:-|–|—|&ndash;|&mdash;|to)\s*(\d{4}))?/gi;

/**
 * The latest year in the page's copyright notice, or null when there is none.
 * A range such as "2008 – 2015" counts as 2015. Years before 1995 or after
 * next year are ignored as false matches.
 */
export function findCopyrightYear(text: string, now: Date): number | null {
  const maxYear = now.getUTCFullYear() + 1;
  let latest: number | null = null;
  for (const match of text.matchAll(COPYRIGHT)) {
    const years = [match[1], match[2]]
      .filter((y): y is string => Boolean(y))
      .map(Number)
      .filter((y) => y >= 1995 && y <= maxYear);
    for (const year of years) {
      if (latest === null || year > latest) latest = year;
    }
  }
  return latest;
}
