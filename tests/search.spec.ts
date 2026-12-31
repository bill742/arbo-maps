import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import path from "node:path";

const importCsv = async (page: Page, name: string, buffer: Buffer) => {
  await page
    .locator('input[type="file"]')
    .setInputFiles({ buffer, mimeType: "text/csv", name });
  await page.getByRole("button", { exact: true, name: "Import" }).click();
  await expect(heading(page)).toBeVisible();
};

const importSample = (page: Page, file: string) =>
  importCsv(
    page,
    file,
    readFileSync(path.join(process.cwd(), "public/samples", file))
  );

const heading = (page: Page) => page.locator("#explorer-node");
const table = (page: Page) =>
  page.getByRole("region", { name: "Budget table" });
const searchBox = (page: Page) =>
  page.getByRole("combobox", { name: "Search this budget" });
const options = (page: Page) =>
  page.getByRole("listbox", { name: "Search results" }).getByRole("option");
const status = (page: Page) => page.getByRole("search").getByRole("status");

test.describe("Search", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/explore");
  });

  test("Verify typing and Enter opens a line item in its level", async ({
    page,
  }) => {
    await importSample(page, "town-budget.csv");
    await page.keyboard.press("/");
    await expect(searchBox(page)).toBeFocused();
    await searchBox(page).pressSequentially("road maint");
    await expect(options(page)).toHaveCount(1);
    await expect(status(page)).toHaveText("1 result");
    await expect(options(page).locator("mark")).toHaveText(["Road", "Maint"]);
    await expect(options(page).first()).toContainText("1,300,000");
    await expect(options(page).first()).toContainText("Public Works");
    await page.keyboard.press("Enter");

    await expect(heading(page)).toHaveText("Public Works");
    const item = table(page).getByRole("button", { name: "Road Maintenance" });
    await expect(item).toHaveAttribute("aria-expanded", "true");
    await expect(item).toBeFocused();
    await expect(searchBox(page)).toHaveValue("");
    await expect(options(page)).toHaveCount(0);

    // Searching for it again after closing it opens it again.
    await item.click();
    await expect(item).toHaveAttribute("aria-expanded", "false");
    await searchBox(page).fill("road maint");
    await page.keyboard.press("Enter");
    await expect(item).toHaveAttribute("aria-expanded", "true");
    await expect(item).toBeFocused();

    await page.goBack();
    await expect(heading(page)).toHaveText("Expenses");
  });

  test("Verify the arrows, Escape and the shortcuts", async ({ page }) => {
    await importSample(page, "town-budget.csv");
    await page.keyboard.press("Control+k");
    await expect(searchBox(page)).toBeFocused();
    await searchBox(page).fill("public works");
    const active = page.locator('[role="option"][aria-selected="true"]');
    await expect(active).toHaveCount(1);
    await expect(active).toContainText("Public Works");
    const activeId = () =>
      searchBox(page).getAttribute("aria-activedescendant");
    await expect(options(page).first()).toHaveAttribute(
      "id",
      (await activeId()) ?? ""
    );
    await page.keyboard.press("ArrowDown");
    await expect(options(page).nth(1)).toHaveAttribute("aria-selected", "true");
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("ArrowUp");
    await expect(options(page).last()).toHaveAttribute("aria-selected", "true");
    // A slash is text here.
    await searchBox(page).pressSequentially("/");
    await expect(searchBox(page)).toHaveValue("public works/");
    await expect(status(page)).toHaveText(/^No matches/);
    await page.keyboard.press("Escape");
    await expect(searchBox(page)).toHaveValue("");
    await expect(searchBox(page)).toHaveAttribute("aria-expanded", "false");
  });

  test("Verify clicking a result in the other tree switches to it", async ({
    page,
  }) => {
    await importSample(page, "town-budget.csv");
    await searchBox(page).fill("property tax");
    await options(page).first().click();
    await expect(page.getByRole("radio", { name: "Revenue" })).toBeChecked();
    await expect(page).toHaveURL(/type=revenue/);
    await expect(
      table(page)
        .getByRole("button", { name: /Property Tax/ })
        .first()
    ).toBeVisible();
  });

  test("Verify a level opens with its heading in focus", async ({ page }) => {
    await importSample(page, "national-budget.csv");
    await searchBox(page).fill("immunization");
    await expect(options(page).first()).toContainText("Disease Prevention");
    await page.keyboard.press("Enter");
    await expect(heading(page)).toHaveText("Immunization");
    await expect(heading(page)).toBeFocused();
    await expect(heading(page)).toBeInViewport();
  });

  test("Verify long lists are cut short and counted", async ({ page }) => {
    const rows = Array.from(
      { length: 1234 },
      (_, index) => `Item ${index},${index + 1}`
    );
    const csv = ["Fund,FY2026", ...rows].join("\n");
    await importCsv(page, "items.csv", Buffer.from(csv));
    await searchBox(page).fill("item");
    await expect(options(page)).toHaveCount(20);
    await expect(options(page).first()).toContainText("Item 1233");
    await expect(status(page)).toHaveText(
      "Showing 20 of 1,234. Type more to narrow it down."
    );
    // Moving past the last visible result scrolls the list.
    await page.keyboard.press("ArrowUp");
    await expect(options(page).last()).toBeInViewport();
  });

  test("Verify search in a right-to-left dataset on a phone", async ({
    browserName,
    page,
  }) => {
    await page.setViewportSize({ height: 700, width: 375 });
    await importSample(page, "rtl-town-budget-arabic.csv");
    // The toast fades in and out, and axe would measure it half transparent.
    await page.reload();
    await searchBox(page).fill("صيانة");
    await expect(options(page).first()).toContainText("صيانة الطرق");
    await expect(options(page).first()).toHaveCSS("direction", "rtl");
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth
      )
    ).toBe(0);
    // axe crashes Playwright's Firefox here. See "Known issues" in
    // context/features/00-roadmap.md.
    if (browserName !== "firefox") {
      const results = await new AxeBuilder({ page }).analyze();
      expect(results.violations).toEqual([]);
    }
    await page.keyboard.press("Enter");
    await expect(heading(page)).toHaveText("الأشغال العامة");
  });
});
