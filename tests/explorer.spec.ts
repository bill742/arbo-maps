import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import path from "node:path";

const importCsv = async (page: Page, name: string, buffer: Buffer) => {
  await page
    .locator('input[type="file"]')
    .setInputFiles({ buffer, mimeType: "text/csv", name });
  await page.getByRole("button", { exact: true, name: "Import" }).click();
  await expect(page.locator("#explorer-node")).toBeVisible();
};

const importSample = (page: Page, file: string) =>
  importCsv(
    page,
    file,
    readFileSync(path.join(process.cwd(), "public/samples", file))
  );

const table = (page: Page) =>
  page.getByRole("region", { name: "Budget table" });
const breadcrumb = (page: Page) =>
  page.getByRole("navigation", { name: "Breadcrumb" });
const heading = (page: Page) => page.locator("#explorer-node");

const drill = async (page: Page, name: string) => {
  await table(page).getByRole("button", { exact: true, name }).click();
  await expect(heading(page)).toHaveText(name);
};

const expectNoAxeViolations = async (page: Page) => {
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);
};

test.describe("Explorer", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/explore");
  });

  test("Verify the first view and drilling down through the table", async ({
    page,
  }) => {
    await importSample(page, "town-budget.csv");
    await expect(heading(page)).toHaveText("Expenses");
    await expect(table(page).getByRole("columnheader")).toHaveText([
      "Fund",
      "FY2026",
    ]);

    await drill(page, "General Fund");
    await drill(page, "Public Works");
    await expect(page).toHaveURL(/\/explore#node=general-fund\/public-works$/);
    await expect(breadcrumb(page).getByRole("listitem")).toHaveText([
      "Expenses",
      "General Fund",
      "Public Works",
    ]);
    const road = table(page).getByRole("row", { name: /Road Maintenance/ });
    await expect(road).toContainText("1,300,000");
    await expect(road.getByRole("button")).toHaveCount(0);

    await breadcrumb(page).getByRole("button", { name: "Expenses" }).click();
    await expect(heading(page)).toHaveText("Expenses");
    await expect(page).toHaveURL(/\/explore$/);
  });

  test("Verify the whole row is clickable", async ({ page }) => {
    await importSample(page, "town-budget.csv");
    const row = table(page).getByRole("row", { name: /General Fund/ });
    const box = await row.boundingBox();
    if (!box) throw new Error("The row has no box");
    await page.mouse.click(box.x + box.width - 20, box.y + box.height / 2);
    await expect(heading(page)).toHaveText("General Fund");
  });

  test("Verify the back button and a reload restore the view", async ({
    page,
  }) => {
    await importSample(page, "town-budget.csv");
    await drill(page, "General Fund");
    await drill(page, "Public Works");
    await page.getByRole("combobox", { name: "Period" }).click();
    await page.getByRole("option", { name: "FY2024" }).click();
    await expect(table(page)).toContainText("1,200,000");

    await page.reload();
    await expect(heading(page)).toHaveText("Public Works");
    await expect(table(page)).toContainText("1,200,000");

    await page.goBack();
    await expect(table(page)).toContainText("1,300,000");
    await page.goBack();
    await expect(heading(page)).toHaveText("General Fund");
    await page.goForward();
    await expect(heading(page)).toHaveText("Public Works");
  });

  test("Verify names from the file are never sent to the server", async ({
    page,
  }) => {
    await importSample(page, "town-budget.csv");
    const sent: string[] = [];
    page.on("request", (request) =>
      sent.push(
        `${request.url()} ${request.headers().referer ?? ""} ${request.postData() ?? ""}`
      )
    );
    await drill(page, "General Fund");
    await page.reload();
    await expect(heading(page)).toHaveText("General Fund");
    expect(sent.length).toBeGreaterThan(0);
    expect(sent.filter((text) => text.includes("general-fund"))).toEqual([]);
  });

  test("Verify the skip link keeps the view", async ({ page }) => {
    await importSample(page, "town-budget.csv");
    await drill(page, "General Fund");
    await page.getByRole("link", { name: /skip/i }).focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/explore#node=general-fund$/);
    await expect(heading(page)).toHaveText("General Fund");
    await drill(page, "Public Works");
    await expect(page).toHaveURL(/#node=general-fund\/public-works$/);
  });

  test("Verify switching between expenses and revenue", async ({ page }) => {
    await importSample(page, "town-budget.csv");
    await drill(page, "General Fund");
    await page.getByRole("radio", { name: "Revenue" }).click();
    await expect(heading(page)).toHaveText("Revenue");
    await expect(page.getByText("22,187,000")).toBeVisible();
    await expect(page).toHaveURL(/\/explore#type=revenue$/);
  });

  test("Verify a link to a missing node opens its closest parent", async ({
    page,
  }) => {
    await importSample(page, "town-budget.csv");
    await page.goto("/explore#node=general-fund/gone&period=FY1999&type=all");
    await expect(heading(page)).toHaveText("General Fund");
    await expect(table(page).getByRole("columnheader").nth(1)).toHaveText(
      "FY2026"
    );
  });

  test("Verify uploading another file clears the view", async ({ page }) => {
    await importSample(page, "town-budget.csv");
    await drill(page, "General Fund");
    await page.getByRole("button", { name: "Upload another file" }).click();
    await expect(
      page.getByRole("button", { name: "Choose a file" })
    ).toBeVisible();
    await expect(page).toHaveURL(/\/explore$/);

    await importSample(page, "research-grant.csv");
    await expect(heading(page)).toHaveText("Total");
    await expect(page.getByRole("radio", { name: "Expenses" })).toHaveCount(0);
  });

  test("Verify drilling down by keyboard keeps focus in the explorer", async ({
    page,
  }) => {
    await importSample(page, "town-budget.csv");
    await table(page)
      .getByRole("button", { exact: true, name: "General Fund" })
      .focus();
    await page.keyboard.press("Enter");
    await expect(heading(page)).toHaveText("General Fund");
    await expect(heading(page)).toBeFocused();
  });

  test("Verify direction applies to the data, not the site", async ({
    page,
  }) => {
    await importSample(page, "rtl-town-budget-arabic.csv");
    const area = page.locator('section[aria-labelledby="explorer-node"]');
    await expect(area).toHaveAttribute("dir", "rtl");
    await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
    await drill(page, "الصندوق العام");

    await page.getByRole("radio", { name: "Left to right" }).click();
    await expect(area).toHaveAttribute("dir", "ltr");
    // The Arabic header lines up with the names below it, on the left.
    await expect(table(page).getByRole("columnheader").first()).toHaveCSS(
      "direction",
      "ltr"
    );
    await page.reload();
    await expect(area).toHaveAttribute("dir", "ltr");
    await expect(heading(page)).toHaveText("الصندوق العام");
  });

  test("Verify negative and missing amounts, and long levels", async ({
    page,
  }) => {
    const rows = Array.from(
      { length: 1200 },
      (_, index) => `Item ${index},1,1`
    );
    const csv = [
      "Fund,FY2025,FY2026",
      "Refunds,-1200,-1200",
      "New,5,",
      ...rows,
    ];
    await importCsv(page, "long.csv", Buffer.from(csv.join("\n")));
    await expect(
      table(page).getByRole("row", { name: /Refunds/ })
    ).toContainText("-1,200");
    await expect(table(page).getByRole("row", { name: /New/ })).toContainText(
      "No data"
    );
    await expect(page.getByText("Showing 500 of 1202 rows")).toBeVisible();
    await page.getByRole("button", { name: "Show more" }).click();
    await expect(page.getByText("Showing 1000 of 1202 rows")).toBeVisible();
    await page.getByRole("button", { name: "Show more" }).click();
    await expect(table(page).locator("tbody tr")).toHaveCount(1202);
    await expect(page.getByRole("button", { name: "Show more" })).toHaveCount(
      0
    );
  });

  test("Verify the explorer has no accessibility issues", async ({ page }) => {
    await importSample(page, "rtl-town-budget-arabic.csv");
    await drill(page, "الصندوق العام");
    // The toast fades in and out, and axe would measure it half transparent.
    await page.reload();
    await expect(heading(page)).toHaveText("الصندوق العام");
    await expectNoAxeViolations(page);

    const themeToggle = page.locator("#themeToggle");
    await themeToggle.click();
    await expect(page.locator("html")).toHaveClass(/dark/);
    await themeToggle.blur();
    await expect(page.getByRole("tooltip")).toHaveCount(0);
    await expectNoAxeViolations(page);
  });
});
