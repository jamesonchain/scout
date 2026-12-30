import type { HTMLElement, Node } from "node-html-parser";

/**
 * Where things sit on a phone, estimated from the page's HTML. Scout has the
 * rendered page but no layout, so this lays the page out roughly as a phone
 * would: one column 358px wide (a 390px screen less its margins), blocks one
 * after another, text wrapped at about 40 characters a line, images scaled
 * to the width. It errs towards placing things higher than they are (a
 * header counts as one bar, menus as closed, sliders as one slide), so Scout
 * only says something is "after scrolling" when it's clearly well down.
 */

/** The content width on a 390px phone. */
const PHONE_WIDTH = 358;
/** The first screen of a 390 × 844 phone, the size Scout's mobile screenshot uses. */
export const FIRST_SCREEN_PX = 844;
/** Only this far down does Scout say something needs scrolling: a quarter screen of margin for the estimate. */
export const CLEARLY_BELOW_PX = Math.round(FIRST_SCREEN_PX * 1.25);

const HEADER_PX = 72;
const SKIP = new Set(["script", "style", "noscript", "template", "head", "meta", "link", "title", "base", "dialog"]);
const TEXT_BLOCKS = new Set(["p", "li", "blockquote", "dd", "dt", "figcaption", "address", "label", "td", "th", "pre", "small"]);
const SECTIONS = new Set(["section", "article", "footer", "aside"]);
/** Classes that hide an element on phones, or overlays a visitor doesn't see on arrival. */
const HIDDEN_CLASS =
  /(^|\s)(hidden|d-none|hidden-xs|hidden-sm|hide-mobile|mobile-hide|hide-on-mobile|visible-lg|visible-md|sr-only|visually-hidden|screen-reader-text|modal|popup|offcanvas|cookie[\w-]*)(\s|$)/i;
/** Sliders show one slide at a time. */
const SLIDER_CLASS = /(swiper-wrapper|slick-track|carousel-inner|slides|splide__list|owl-stage)/i;
/** Bars pinned to the screen, like a sticky call button or a fixed booking bar. */
const PINNED = /(^|\s)(sticky|fixed|fixed-top|fixed-bottom|sticky-top|sticky-bottom|position-fixed|position-sticky)(\s|$)|position\s*:\s*(fixed|sticky)/i;
const BUTTON_CLASS = /(^|[\s-])(btn|button|cta)([\s-]|$)/i;

export type FoldTargets = Record<string, (el: HTMLElement) => boolean>;
/** Each target's estimated top on a phone, in px from the top of the page; null when the page has none Scout could place. */
export type FoldPositions<T extends FoldTargets> = { [K in keyof T]: number | null };

const lines = (text: string, perLine: number) => Math.max(1, Math.ceil(text.trim().length / perLine));
const num = (value: string | undefined) => {
  const n = Number.parseInt(value ?? "", 10);
  return Number.isFinite(n) && n > 0 ? n : null;
};

function hidden(el: HTMLElement): boolean {
  if (el.hasAttribute("hidden")) return true;
  if (/display\s*:\s*none|visibility\s*:\s*hidden/i.test(el.getAttribute("style") ?? "")) return true;
  if (el.tagName === "INPUT" && (el.getAttribute("type") ?? "").toLowerCase() === "hidden") return true;
  return HIDDEN_CLASS.test(el.getAttribute("class") ?? "");
}

function imageHeight(el: HTMLElement): number {
  const width = num(el.getAttribute("width"));
  const height = num(el.getAttribute("height"));
  if (width && height) return width <= 80 ? 0 : Math.min(700, (Math.min(PHONE_WIDTH, width) * height) / width);
  return /logo|icon|avatar|badge/i.test(`${el.getAttribute("class") ?? ""} ${el.getAttribute("src") ?? ""}`) ? 40 : 200;
}

/** The height a single block takes on a phone, for elements Scout doesn't look inside. */
function blockHeight(el: HTMLElement): number | null {
  const tag = (el.tagName ?? "").toLowerCase();
  const text = el.text.replace(/\s+/g, " ");
  if (tag === "img") return imageHeight(el);
  if (tag === "video") return 200;
  if (tag === "iframe") return Math.min(600, num(el.getAttribute("height")) ?? 300);
  if (tag === "svg") return Math.min(200, num(el.getAttribute("height")) ?? 24);
  if (tag === "h1") return lines(text, 18) * 40 + 16;
  if (tag === "h2") return lines(text, 22) * 34 + 16;
  if (/^h[3-6]$/.test(tag)) return lines(text, 28) * 28 + 12;
  if (TEXT_BLOCKS.has(tag)) {
    const images = el.querySelectorAll("img").reduce((sum, img) => sum + imageHeight(img), 0);
    return lines(text, 40) * 24 + 12 + images;
  }
  if (tag === "textarea") return 130;
  if (tag === "input" || tag === "select") return 56;
  if (tag === "button") return 52;
  if (tag === "a" && (BUTTON_CLASS.test(el.getAttribute("class") ?? "") || el.getAttribute("role") === "button")) return 52;
  return null;
}

/**
 * Lays the page's body out as a phone would, roughly, and returns where the
 * first element matching each target starts. Everything in the header,
 * its menu included, and anything pinned to the screen counts as the first
 * screen, since phone headers often keep a call or cart button beside the
 * menu. A menu elsewhere takes no space and sits where it is.
 */
export function phonePositions<T extends FoldTargets>(body: HTMLElement, targets: T): FoldPositions<T> {
  const found = Object.fromEntries(Object.keys(targets).map((k) => [k, null])) as FoldPositions<T>;
  const keys = Object.keys(targets) as (keyof T)[];
  const record = (el: HTMLElement, y: number) => {
    for (const key of keys) {
      if (found[key] !== null) continue;
      if (targets[key]!(el) || el.querySelectorAll("*").some((child) => targets[key]!(child))) found[key] = Math.round(y);
    }
  };
  let headerSeen = false;

  const visit = (node: Node, y: number): number => {
    if (node.nodeType === 3) {
      const text = node.text.trim();
      return text ? y + lines(text, 40) * 24 : y;
    }
    if (node.nodeType !== 1) return y;
    const el = node as HTMLElement;
    const tag = (el.tagName ?? "").toLowerCase();
    if (SKIP.has(tag) || hidden(el)) return y;

    const banner = !headerSeen && (tag === "header" || el.getAttribute("role") === "banner");
    if (banner) {
      // One bar on a phone: what's in it, or behind its menu button, counts as the top.
      headerSeen = true;
      for (const child of el.querySelectorAll("*")) if (!hidden(child)) record(child, y);
      return y + HEADER_PX;
    }
    if (PINNED.test(`${el.getAttribute("class") ?? ""} ${el.getAttribute("style") ?? ""}`)) {
      // Pinned to the screen: seen on arrival wherever it is in the page.
      record(el, 0);
      return y;
    }
    if (tag === "nav") {
      // A menu folds away on a phone and takes no space.
      for (const child of el.querySelectorAll("*")) if (!hidden(child)) record(child, y);
      return y;
    }

    const block = blockHeight(el);
    if (block !== null) {
      record(el, y);
      return y + block;
    }

    for (const key of keys) if (found[key] === null && targets[key]!(el)) found[key] = Math.round(y);
    let next = y + (SECTIONS.has(tag) ? 32 : 0);
    const slider = SLIDER_CLASS.test(el.getAttribute("class") ?? "");
    const children = slider ? el.childNodes.filter((c) => c.nodeType === 1).slice(0, 1) : el.childNodes;
    for (const child of children) next = visit(child, next);
    return next + (SECTIONS.has(tag) ? 32 : 0);
  };

  visit(body, 0);
  return found;
}
