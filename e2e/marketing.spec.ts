import { expect, test } from "@playwright/test";
import { getPlan } from "../src/config/plans";
import { planPriceParts } from "../src/lib/pricing";

const PAGES = [
  "/",
  "/features",
  "/pricing",
  "/examples",
  "/examples/paul-calder-dental-leeds",
  "/for/web-designers",
  "/for/seo-freelancers",
  "/for/agencies",
  "/blog",
  "/blog/how-the-opportunity-score-works",
  "/changelog",
  "/help",
  "/help/credits",
  "/how-it-works",
  "/privacy",
  "/terms",
  "/refund-policy",
  "/acceptable-use",
];

test.describe("marketing pages", () => {
  for (const path of PAGES) {
    test(`${path} renders with one h1, an absolute canonical and a share image`, async ({ page }) => {
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);
      await expect(page.locator("h1")).toHaveCount(1);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /^https?:\/\/[^/]+/);
      await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", /^https?:\/\/.+opengraph-image/);
      // Nothing may push the page wider than the screen.
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow).toBeLessThanOrEqual(0);
    });
  }

  test("an unknown blog post is a 404", async ({ page }) => {
    const response = await page.goto("/blog/not-a-real-post");
    expect(response?.status()).toBe(404);
  });
});

test.describe("phone layout guards", () => {
  test("every public route fits the 360px viewport without horizontal scrolling", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 780 });
    for (const path of [...new Set([...PAGES, "/login", "/signup"])]) {
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBe(360);
    }
  });

  test("primary controls on marketing and auth routes have 44px touch targets", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 780 });
    const routes = ["/", "/pricing", "/how-it-works", "/login", "/signup"];
    for (const path of routes) {
      await page.goto(path);
      const shortTargets = await page
        .locator('button:visible:not([data-nextjs-dev-tools-button]), [role="button"]:visible, [role="tab"]:visible, [role="radio"]:visible, nav a:visible')
        .evaluateAll((elements) =>
          elements.flatMap((element) => {
            const bounds = element.getBoundingClientRect();
            return bounds.height < 44 ? [`${element.tagName} ${element.textContent?.trim().slice(0, 40) ?? ""}: ${bounds.height}px`] : [];
          }),
        );
      expect(shortTargets, path).toEqual([]);
    }

    await page.goto("/");
    await page.getByRole("button", { name: "Open menu" }).click();
    const shortMenuTargets = await page
      .locator('[role="dialog"] a:visible, [role="dialog"] button:visible')
      .evaluateAll((elements) =>
        elements.flatMap((element) => {
          const bounds = element.getBoundingClientRect();
          return bounds.height < 44 ? [`${element.tagName} ${element.textContent?.trim().slice(0, 40) ?? ""}: ${bounds.height}px`] : [];
        }),
      );
    expect(shortMenuTargets, "site menu").toEqual([]);
  });
});

test.describe("sample reports", () => {
  test("say what Scout saw and which pages it checked, never that a form on another page is missing", async ({ page }) => {
    await page.goto("/examples/shedevr-dessert-elegance-cafe-patisserie-portland");
    await expect(page.getByText("Pages checked: the homepage and /s/order", { exact: true })).toBeVisible();
    // The report shows its top findings; the form on /s/order is now a low one below them.
    await expect(page.getByRole("heading", { name: "No tap to call link found" })).toBeVisible();
    await expect(page.getByText("Scout checked the homepage and 1 linked page (/s/order) and found no tap to call link")).toBeVisible();
    await expect(page.getByRole("heading", { name: /^No contact form/ })).toHaveCount(0);
    await expect(page.getByRole("heading", { name: /online booking/i })).toHaveCount(0);
  });
});

test.describe("pricing", () => {
  test("shows the prices from the shared plan config", async ({ page }) => {
    await page.goto("/pricing");
    for (const [id, title] of [
      ["starter", "Starter"],
      ["pro_monthly", "Pro"],
      ["agency", "Agency"],
    ] as const) {
      await expect(page.getByLabel(`${title} plan`)).toContainText(planPriceParts(getPlan(id)).amount);
    }
    await expect(page.getByText(`${planPriceParts(getPlan("topup")).amount}, on any plan`).first()).toBeVisible();
  });

  test("switches Pro to yearly billing", async ({ page }) => {
    await page.goto("/pricing");
    const pro = page.getByLabel("Pro plan");
    await pro.getByRole("radio", { name: "Yearly" }).click();
    await expect(pro).toContainText(planPriceParts(getPlan("pro_yearly")).amount);
    await expect(pro).toContainText("/year");
  });
});

test.describe("home demo", () => {
  test("steps through a real lead without signing up", async ({ page }) => {
    await page.goto("/");
    const demo = page.locator("#demo");
    await expect(demo.getByRole("tab", { name: /Score/ })).toHaveAttribute("aria-selected", "true");

    await demo.getByRole("button", { name: /Next: Issues/ }).click();
    await expect(demo.getByRole("tab", { name: /Issues/ })).toHaveAttribute("aria-selected", "true");

    await demo.getByRole("tab", { name: /Pitch/ }).click();
    // The pitch is Scout's recommended template, filled from the sample's audit.
    await expect(demo.getByText(/^Template:/)).toBeVisible();
    await expect(demo.getByLabel("Email body")).toContainText("/examples/");

    await demo.getByRole("button", { name: /Paul Calder Dental/ }).click();
    await expect(demo.getByRole("heading", { name: "Paul Calder Dental" })).toBeVisible();
    // The last step links to the full sample report.
    await demo.getByRole("tab", { name: /Pitch/ }).click();
    await expect(demo.getByRole("link", { name: /Open the full report/ })).toHaveAttribute(
      "href",
      "/examples/paul-calder-dental-leeds",
    );
  });

  test("tabs move with the arrow keys", async ({ page }) => {
    await page.goto("/");
    const demo = page.locator("#demo");
    await demo.getByRole("tab", { name: /Score/ }).focus();
    await page.keyboard.press("ArrowRight");
    await expect(demo.getByRole("tab", { name: /Issues/ })).toBeFocused();
    await expect(demo.getByRole("tab", { name: /Issues/ })).toHaveAttribute("aria-selected", "true");
  });
});

test.describe("seo files", () => {
  test("the sitemap lists public pages with absolute urls", async ({ request }) => {
    const response = await request.get("/sitemap.xml");
    expect(response.ok()).toBe(true);
    const xml = await response.text();
    const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]!);
    expect(locs.length).toBeGreaterThan(15);
    for (const loc of locs) expect(loc).toMatch(/^https?:\/\//);
    expect(locs.some((loc) => loc.endsWith("/pricing"))).toBe(true);
    expect(locs.some((loc) => loc.includes("/r/"))).toBe(false);
  });

  test("robots allows the site, blocks the app and points at the sitemap", async ({ request }) => {
    const text = await (await request.get("/robots.txt")).text();
    expect(text).toContain("Allow: /");
    expect(text).toContain("Disallow: /api/");
    expect(text).toContain("Disallow: /r/");
    expect(text).toMatch(/Sitemap: https?:\/\/\S+\/sitemap\.xml/);
  });

  test("share images render as png", async ({ page, request }) => {
    await page.goto("/pricing");
    const url = await page.locator('meta[property="og:image"]').getAttribute("content");
    const response = await request.get(new URL(url!).pathname);
    expect(response.ok()).toBe(true);
    expect(response.headers()["content-type"]).toContain("image/png");
  });
});
