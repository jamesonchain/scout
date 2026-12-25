/**
 * The Christmas theme: on from Dec 20 to Jan 6, Lagos time, unless
 * NEXT_PUBLIC_SEASONAL_THEME says "on" (always) or "off" (never).
 *
 * Pages are static, so the date is checked in the browser by a tiny script
 * that runs before the first paint (seasonScript). It marks <html> with
 * data-season="christmas", and CSS shows or hides the seasonal parts: no
 * layout shift, and the theme turns itself off after Jan 6 with no rebuild.
 */
export const SEASONAL_SETTINGS = ["auto", "on", "off"] as const;
export type SeasonalSetting = (typeof SEASONAL_SETTINGS)[number];

/** Lagos is UTC+1 all year, with no daylight saving. */
const LAGOS_OFFSET_MS = 60 * 60 * 1000;

/** The favicon with the Santa hat, from public/. */
export const CHRISTMAS_ICON = "/seasonal/icon-christmas.svg";

/** localStorage keys, shared by the script and the components. */
export const SEASON_KEYS = {
  /** The season the banner was dismissed in, e.g. "2026". */
  banner: "scout-season-banner",
  /** "off" when the visitor turned the snow off. */
  snow: "scout-snow",
} as const;

export function seasonalSetting(value: string | undefined = process.env.NEXT_PUBLIC_SEASONAL_THEME): SeasonalSetting {
  return (SEASONAL_SETTINGS as readonly string[]).includes(value ?? "") ? (value as SeasonalSetting) : "auto";
}

/** Dec 20 to Jan 6 inclusive, by the date in Lagos. */
export function isChristmasSeason(date: Date): boolean {
  const lagos = new Date(date.getTime() + LAGOS_OFFSET_MS);
  const month = lagos.getUTCMonth();
  const day = lagos.getUTCDate();
  return (month === 11 && day >= 20) || (month === 0 && day <= 6);
}

export function christmasActive(setting: SeasonalSetting, date: Date): boolean {
  return setting === "on" || (setting === "auto" && isChristmasSeason(date));
}

/** "2026" for Dec 2026 and Jan 2027 alike, so a dismissed banner stays dismissed for the season. */
export function seasonId(date: Date): string {
  const lagos = new Date(date.getTime() + LAGOS_OFFSET_MS);
  return String(lagos.getUTCMonth() === 0 ? lagos.getUTCFullYear() - 1 : lagos.getUTCFullYear());
}

/** Whether <html> is marked for the season; for client components after the script ran. */
export function seasonOnPage(): boolean {
  return typeof document !== "undefined" && document.documentElement.dataset.season === "christmas";
}

/**
 * The inline script for the top of <body>. Same rules as above, written out
 * small because it runs on every page before anything is drawn. It also
 * swaps the favicon for the S in a Santa hat, and keeps watching <head>
 * (only its direct children, which is cheap) for icon links React adds
 * back later, on hydration or navigation.
 */
export function seasonScript(setting: SeasonalSetting): string {
  return `(function(){try{var s=${JSON.stringify(setting)},d=new Date(Date.now()+${LAGOS_OFFSET_MS}),m=d.getUTCMonth(),n=d.getUTCDate();
if(!(s==="on"||(s==="auto"&&((m===11&&n>=20)||(m===0&&n<=6)))))return;
var h=document.documentElement,l=localStorage,y=String(m===0?d.getUTCFullYear()-1:d.getUTCFullYear());h.dataset.season="christmas";
if(l.getItem("${SEASON_KEYS.banner}")===y)h.dataset.seasonBanner="dismissed";if(l.getItem("${SEASON_KEYS.snow}")==="off")h.dataset.snow="off";
var f=function(){document.querySelectorAll('link[rel~="icon"][type="image/svg+xml"]').forEach(function(e){e.href="${CHRISTMAS_ICON}"})};f();new MutationObserver(f).observe(document.head,{childList:true});
}catch(e){}})();`;
}
