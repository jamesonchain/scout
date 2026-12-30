const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]", "host.docker.internal"]);

/**
 * True for a Postgres on this machine, such as the e2e test database. Those
 * are reached over plain TCP; anything else is Neon, reached over WebSockets.
 */
export function isLocalDatabaseUrl(url: string): boolean {
  try {
    return LOCAL_HOSTS.has(new URL(url).hostname);
  } catch {
    return false;
  }
}

const NEON_HOST = /\.neon\.tech$/i;

/**
 * True when a Neon URL goes through Neon's connection pooler (a host like
 * ep-name-pooler.region.aws.neon.tech), which the app should use at
 * runtime: functions open many short connections. Non-Neon URLs count as
 * fine, since only Neon has the pooler.
 */
export function isPooledDatabaseUrl(url: string): boolean {
  try {
    const host = new URL(url).hostname;
    return !NEON_HOST.test(host) || /-pooler\./i.test(host);
  } catch {
    return false;
  }
}

/**
 * The direct (unpooled) form of a Neon URL, for migrations, which take locks
 * the pooler doesn't keep between statements. Anything else is returned as is.
 */
export function directDatabaseUrl(url: string): string {
  try {
    const parsed = new URL(url);
    if (!NEON_HOST.test(parsed.hostname)) return url;
    parsed.hostname = parsed.hostname.replace(/-pooler\./i, ".");
    return parsed.toString();
  } catch {
    return url;
  }
}
