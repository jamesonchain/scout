import { expect, test } from "@playwright/test";
import manchesterDentists from "../../src/server/discovery/__fixtures__/overpass-manchester-dentists.json";
import { createSignedInState } from "../support/signed-in-state";
import { createTestAuth } from "../support/test-auth";

/**
 * City suggestions in the location field. The test database holds recorded
 * GeoNames rows (scripts/prepare-test-db.ts) and the offline server answers
 * a search on Manchester with dentists recorded from OpenStreetMap there.
 */
const STATE = `e2e/.auth/places-${process.pid}.json`;
const MANCHESTER_UK = "Manchester, England, United Kingdom";
const MANCHESTER_ID = 2643123;
const RECORDED_NAMES = new Set(manchesterDentists.elements.map((e) => e.tags.name));

test.describe.configure({ mode: "serial" });
test.use({ storageState: STATE });

test.beforeAll(async () => {
  await createSignedInState(STATE, "places");
});

async function searchRow(id: string) {
  const { pool } = createTestAuth();
  try {
    const { rows } = await pool.query(
      "select location, place_id, latitude, longitude, country_code, location_input from searches where id = $1",
      [id],
    );
    return rows[0] as {
      location: string;
      place_id: number | null;
      latitude: number | null;
      longitude: number | null;
      country_code: string | null;
      location_input: string | null;
    };
  } finally {
    await pool.end();
  }
}

test.describe("location autocomplete", () => {
  test("typing man suggests cities, and arrows, Enter and Escape work", async ({ page }) => {
    await page.goto("/searches/new");
    const field = page.getByRole("combobox", { name: "Location" });
    await field.pressSequentially("man");

    const list = page.getByRole("listbox", { name: "Matching cities" });
    await expect(list.getByRole("option", { name: MANCHESTER_UK })).toBeVisible();
    await expect(list.getByRole("option")).toHaveCount(8);
    await expect(field).toHaveAttribute("aria-expanded", "true");

    // The first suggestion starts active; Arrow down moves on, Enter picks it.
    // Its text starts with the country flag, which is hidden from screen readers.
    const second = (await list.getByRole("option").nth(1).innerText()).replace(/^[^\p{L}]+/u, "").replace(/\s+/g, " ").trim();
    await field.press("ArrowDown");
    await expect(list.getByRole("option").nth(1)).toHaveAttribute("aria-selected", "true");
    await field.press("Enter");
    await expect(field).toHaveValue(second);
    await expect(list).toBeHidden();
    await expect(page).toHaveURL(/\/searches\/new$/);

    await field.fill("");
    await field.pressSequentially("lagos");
    // Lagos's state shares its name, so the label skips it.
    await expect(list.getByRole("option").first()).toHaveText(/Lagos, Nigeria$/);
    await field.press("Escape");
    await expect(list).toBeHidden();
    await expect(field).toHaveAttribute("aria-expanded", "false");
  });

  test("accents are ignored and an unknown place says so", async ({ page }) => {
    await page.goto("/searches/new");
    const field = page.getByRole("combobox", { name: "Location" });
    await field.pressSequentially("sao");
    await expect(page.getByRole("option").first()).toHaveText(/São Paulo/);

    await field.fill("");
    await field.pressSequentially("qxz");
    await expect(page.getByText("No matching city.")).toBeVisible();
  });

  test("picking Manchester UK runs the search on Manchester", async ({ page }) => {
    test.setTimeout(90_000);
    await page.goto("/searches/new");
    await page.getByLabel("Niche", { exact: true }).fill("Dentists");
    const field = page.getByRole("combobox", { name: "Location" });
    await field.pressSequentially("man");
    await page.getByRole("option", { name: MANCHESTER_UK }).click();
    await expect(field).toHaveValue(MANCHESTER_UK);

    await page.getByRole("button", { name: "Find businesses" }).click();
    await expect(page).toHaveURL(/\/searches\/(?!new)[\w-]+$/);
    await expect(page.getByRole("heading", { name: `Dentists in ${MANCHESTER_UK}` })).toBeVisible();

    const id = new URL(page.url()).pathname.split("/").pop()!;
    const saved = await searchRow(id);
    expect(saved.place_id).toBe(MANCHESTER_ID);
    expect(saved.country_code).toBe("GB");
    expect(saved.latitude).toBeCloseTo(53.48, 1);
    expect(saved.longitude).toBeCloseTo(-2.24, 1);
    expect(saved.location_input).toBeNull();

    // The results are the dentists recorded in Manchester, all within the 10 km radius.
    const rows = page.getByRole("table").getByRole("row");
    await expect(async () => {
      await page.reload();
      await expect(rows.nth(1)).toBeVisible({ timeout: 2_000 });
    }).toPass({ timeout: 45_000 });
    const names = await page.getByRole("table").locator("tbody tr td:first-child a:first-child").allInnerTexts();
    expect(names.length).toBeGreaterThan(5);
    for (const name of names) expect(RECORDED_NAMES, name).toContain(name.trim());
    const distances = await page.getByRole("table").locator("tbody tr td:nth-child(6)").allInnerTexts();
    for (const d of distances) expect(Number.parseFloat(d)).toBeLessThanOrEqual(10);
  });

  test("submitting typed text without picking uses the top match and says so", async ({ page }) => {
    await page.goto("/searches/new");
    await page.getByLabel("Niche", { exact: true }).fill("Dentists");
    const field = page.getByRole("combobox", { name: "Location" });
    await field.fill("manchester uk");
    await field.press("Escape");
    await page.getByRole("button", { name: "Find businesses" }).click();
    await expect(page).toHaveURL(/\/searches\/(?!new)[\w-]+$/);
    await expect(page.getByRole("heading", { name: `Dentists in ${MANCHESTER_UK}` })).toBeVisible();
    await expect(page.getByTestId("search-place-note")).toHaveText(
      `You typed “manchester uk”, so Scout searched ${MANCHESTER_UK}.`,
    );
    const saved = await searchRow(new URL(page.url()).pathname.split("/").pop()!);
    expect(saved.place_id).toBe(MANCHESTER_ID);
    expect(saved.location_input).toBe("manchester uk");
  });
});
