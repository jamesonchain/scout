/**
 * "Pages checked: the homepage, /contact and /s/order": the line a report
 * shows under the site's name, so a reader knows what a finding is based on.
 */
export function pagesCheckedLine(paths: string[]): string {
  const named = paths.map((p, i) => (i === 0 || p === "/" ? "the homepage" : p));
  const unique = [...new Set(named.length > 0 ? named : ["the homepage"])];
  const list = unique.length === 1 ? unique[0]! : `${unique.slice(0, -1).join(", ")} and ${unique.at(-1)}`;
  return `Pages checked: ${list}`;
}

/** The paths a scan read, from its stored signals; scans before Scout read linked pages checked the homepage only. */
export function pagesCheckedFrom(signals: unknown, scanUrl: string): string[] {
  const pages = (signals as { pages?: { checked?: unknown } } | null)?.pages;
  if (pages && Array.isArray(pages.checked) && pages.checked.every((p) => typeof p === "string") && pages.checked.length > 0) {
    return pages.checked as string[];
  }
  try {
    return [new URL(scanUrl).pathname];
  } catch {
    return ["/"];
  }
}
