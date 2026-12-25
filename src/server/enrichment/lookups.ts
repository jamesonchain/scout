import "server-only";
import type { ContextDevClient } from "@/server/providers/context-dev";
import { fetchMapsPlace, searchDirectories } from "./sources";
import type { WaterfallDeps } from "./waterfall";

/** The paid steps of the contact waterfall, or none when Context.dev is not set up. */
export function contactLookups(client: ContextDevClient | null): Pick<WaterfallDeps, "lookupMaps" | "searchDirectories"> {
  return client
    ? { lookupMaps: (business) => fetchMapsPlace(client, business), searchDirectories: (business) => searchDirectories(client, business) }
    : { lookupMaps: null, searchDirectories: null };
}
