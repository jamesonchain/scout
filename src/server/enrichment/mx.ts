import { promises as dns } from "node:dns";

export type MxResolver = (domain: string) => Promise<{ exchange: string; priority: number }[]>;

/** Answers that mean "this domain takes no mail", as opposed to a lookup that failed. */
const NO_MAIL = new Set(["ENOTFOUND", "ENODATA", "ENONAME", "NXDOMAIN"]);

/**
 * Whether a domain can receive email, from its MX records only. No mail
 * server is ever contacted: Scout does not probe mailboxes. True with at
 * least one real MX (a lone "." is the null MX, RFC 7505), false when DNS
 * says there are none, null when the lookup itself failed.
 */
export async function hasMxRecords(domain: string, resolve: MxResolver = dns.resolveMx): Promise<boolean | null> {
  try {
    const records = await resolve(domain);
    return records.some((r) => r.exchange !== "" && r.exchange !== ".");
  } catch (error) {
    const code = (error as { code?: string }).code;
    return code && NO_MAIL.has(code) ? false : null;
  }
}

/** Checks each domain once, however many addresses share it. */
export async function checkMxForDomains(
  domains: string[],
  resolve?: MxResolver,
): Promise<Map<string, boolean | null>> {
  const unique = [...new Set(domains.map((d) => d.toLowerCase()))];
  const answers = await Promise.all(unique.map((d) => hasMxRecords(d, resolve)));
  return new Map(unique.map((d, i) => [d, answers[i]!]));
}
