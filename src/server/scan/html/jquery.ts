const VERSION = String.raw`(\d+\.\d+(?:\.\d+)?)`;

const SRC_PATTERNS = [
  // jquery-1.11.3.min.js, jquery-3.6.0.js
  new RegExp(String.raw`jquery[-.]${VERSION}(?:\.slim)?(?:\.min)?\.js`, "i"),
  // /ajax/libs/jquery/2.1.4/jquery.min.js, jquery@3.6.0
  new RegExp(String.raw`jquery(?:/|@)${VERSION}`, "i"),
  // WordPress: wp-includes/js/jquery/jquery.min.js?ver=3.7.1
  new RegExp(String.raw`/jquery(?:\.min)?\.js\?ver=${VERSION}`, "i"),
];

const BANNER = new RegExp(String.raw`jQuery (?:JavaScript Library )?v${VERSION}`, "i");

/**
 * Finds jQuery on a page and its version when the file name, CDN path or
 * the library's own banner gives it away. jquery-migrate and jQuery UI do not
 * count as jQuery itself.
 */
export function detectJquery(
  scriptSrcs: string[],
  inlineScripts: string,
): { present: boolean; version: string | null } {
  const core = scriptSrcs.filter(isJqueryCore);
  for (const src of core) {
    for (const pattern of SRC_PATTERNS) {
      const match = src.match(pattern);
      if (match) return { present: true, version: match[1] };
    }
  }
  const banner = inlineScripts.match(BANNER);
  if (banner) return { present: true, version: banner[1] };
  return { present: core.length > 0, version: null };
}

/** jquery.js, jquery-3.6.0.min.js or a CDN path, but not plugins or migrate. */
function isJqueryCore(src: string): boolean {
  const path = src.split(/[?#]/)[0];
  const file = path.slice(path.lastIndexOf("/") + 1);
  return /^jquery(?:-\d+(?:\.\d+)*)?(?:\.slim)?(?:\.min)?\.js$/i.test(file) || /jquery(?:\/|@)\d/i.test(path);
}

/** Compares dotted versions: negative when a is older than b. */
export function compareVersions(a: string, b: string): number {
  const pa = a.split(".").map(Number);
  const pb = b.split(".").map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const diff = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}
