import { PROVIDER_TIME_LIMIT_MS } from "@/config/runtime";
import { ProviderError } from "@/server/discovery/providers/http";
import type { ContextDevClient } from "@/server/providers/context-dev";
import { creditsUsed } from "@/server/providers/credits";
import { parseBrand } from "../brand";
import type { BrandData } from "../types";
import { decodeDataUrl } from "./data-url";

export const DESKTOP_VIEWPORT = { width: 1440, height: 900 };
export const MOBILE_VIEWPORT = { width: 390, height: 844 };
const TIMEOUT = { milliseconds: PROVIDER_TIME_LIMIT_MS };

export type Screenshot = { bytes: Uint8Array; contentType: string };

export type PageScrape = {
  finalUrl: string;
  html: string;
  markdown: string | null;
  screenshot: Screenshot | null;
  credits: number;
};

/**
 * Scrapes the home page once for its rendered HTML, a markdown copy (used
 * later for AI copywriting) and a desktop screenshot. 1 credit.
 */
export async function scrapePage(client: ContextDevClient, url: string): Promise<PageScrape> {
  const response = await client.web.scrape({
    url,
    formats: { html: true, markdown: true, screenshot: true },
    sharedParams: { viewport: DESKTOP_VIEWPORT, dismissCookies: true, dismissPopups: true },
    screenshotParams: { area: "viewport", format: "jpeg" },
    timeoutOpts: TIMEOUT,
  });
  const credits = creditsUsed(response, 1);
  const html = response.html?.success ? response.html.data : null;
  if (!html) throw new ProviderError("context_dev", response.html?.message ?? "The page could not be loaded", undefined);
  return {
    finalUrl: response.url ?? url,
    html,
    markdown: response.markdown?.success ? (response.markdown.data ?? null) : null,
    screenshot: response.screenshot?.success ? decodeDataUrl(response.screenshot.data) : null,
    credits,
  };
}

/** One more page's rendered HTML only, for finding contacts. 1 credit. */
export async function scrapeHtmlOnly(
  client: ContextDevClient,
  url: string,
): Promise<{ finalUrl: string; html: string; credits: number }> {
  const response = await client.web.scrape({
    url,
    formats: { html: true },
    sharedParams: { viewport: DESKTOP_VIEWPORT, dismissCookies: true, dismissPopups: true },
    timeoutOpts: TIMEOUT,
  });
  const credits = creditsUsed(response, 1);
  const html = response.html?.success ? response.html.data : null;
  if (!html) throw new ProviderError("context_dev", response.html?.message ?? "The page could not be loaded", undefined);
  return { finalUrl: response.url ?? url, html, credits };
}

/** A phone-sized screenshot of the first screen. 1 credit. */
export async function captureMobile(
  client: ContextDevClient,
  url: string,
): Promise<{ screenshot: Screenshot | null; credits: number }> {
  const response = await client.web.scrape({
    url,
    formats: { screenshot: true },
    sharedParams: { viewport: MOBILE_VIEWPORT, dismissCookies: true, dismissPopups: true },
    screenshotParams: { area: "viewport", format: "jpeg" },
    timeoutOpts: TIMEOUT,
  });
  return {
    screenshot: response.screenshot?.success ? decodeDataUrl(response.screenshot.data) : null,
    credits: creditsUsed(response, 1),
  };
}

/** Logo, colors, fonts and socials for the domain. 10 credits. */
export async function lookupBrand(
  client: ContextDevClient,
  domain: string,
): Promise<{ brand: BrandData | null; credits: number }> {
  const response = await client.brand.lookup({ type: "by_domain", domain });
  return { brand: parseBrand(response), credits: creditsUsed(response, 10) };
}
