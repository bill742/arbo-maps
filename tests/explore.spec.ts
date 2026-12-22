import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { readFileSync } from "node:fs";

import { MAX_FILE_BYTES } from "../src/lib/csv-format";
import { SAMPLE_FILES } from "../src/lib/sample-files";

const trySample = async (page: Page, title: string) => {
  const sample = SAMPLE_FILES.find((file) => file.title === title);
  await page
    .getByRole("button", {
      exact: true,
      name: `${sample?.title} ${sample?.description}`,
    })
    .click();
  await expect(page.locator("#review-status-heading")).toBeVisible();
};

const problems = (page: Page) =>
  page.getByRole("region", { name: "Problems found" });

const expectNoAxeViolations = async (page: Page) => {
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);
};

const switchToDark = async (page: Page) => {
  const themeToggle = page.locator("#themeToggle");
  await themeToggle.click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await themeToggle.blur();
  await expect(page.getByRole("tooltip")).toHaveCount(0);
};

test.describe("Explore: upload", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/explore");
  });

  test("Verify the page has metadata and no accessibility issues", async ({
    page,
  }) => {
    expect(await page.title()).toBe(
      `Explore | ${process.env.NEXT_PUBLIC_SITE_NAME}`
    );
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      "content",
      /noindex/
    );
    await expect(
      page.getByRole("button", { name: "Choose a file" })
    ).toBeVisible();
    await expectNoAxeViolations(page);
    await switchToDark(page);
    await expectNoAxeViolations(page);
  });

  test("Verify a file over the size limit is refused", async ({ page }) => {
    await page.locator('input[type="file"]').setInputFiles({
      buffer: Buffer.alloc(MAX_FILE_BYTES + 1, "a"),
      mimeType: "text/csv",
      name: "huge.csv",
    });
    await expect(page.getByText(/the limit is 5 MB/)).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Choose a file" })
    ).toBeVisible();
  });

  test("Verify a chosen file is read and checked", async ({ page }) => {
    await page.locator('input[type="file"]').setInputFiles({
      buffer: Buffer.from("Fund,FY2026\nParks,100\nRoads,abc\nLibrary,50\n"),
      mimeType: "text/csv",
      name: "my-budget.csv",
    });
    await expect(page.getByText("my-budget.csv")).toBeVisible();
    await expect(page.getByLabel("Title")).toHaveValue("My budget");
    await expect(page.locator("#review-status-heading")).toHaveText(
      "1 error to fix before importing"
    );
    await expect(problems(page)).toContainText("abc");
  });
});

test.describe("Explore: review", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/explore");
  });

  test("Verify the broken sample reports each mistake by row and column", async ({
    page,
  }) => {
    await trySample(page, "Broken budget");
    await expect(page.locator("#review-status-heading")).toHaveText(
      "6 errors to fix before importing"
    );

    const expected = [
      ["3", "Department"],
      ["4", "FY2025"],
      ["5", "Type"],
      ["6", "Program"],
      ["7", "Fund"],
      ["8", "FY2026"],
    ];
    const rows = problems(page).locator("tbody tr");
    await expect(rows).toHaveCount(expected.length);
    for (const [index, [row, column]] of expected.entries()) {
      await expect(rows.nth(index).locator("td").nth(0)).toHaveText(row);
      await expect(rows.nth(index).locator("td").nth(1)).toHaveText(column);
    }

    const preview = page.getByRole("region", { name: "File preview" });
    await expect(preview.getByText("(has a problem)")).toHaveCount(
      expected.length
    );
    await expect(
      page.getByRole("link", { exact: true, name: "CSV format guide" })
    ).toHaveAttribute("href", "/docs/csv-format#rules");

    await page.getByRole("button", { name: "Import" }).click();
    await expect(page.getByText("Fix the 6 errors below first.")).toBeVisible();
    await expect(page.locator("#review-status-heading")).toBeVisible();
  });

  test("Verify the review step has no accessibility issues", async ({
    browserName,
    page,
  }) => {
    // axe crashes Playwright's Firefox (a segfault) on this step only. See
    // "Known issues" in context/features/00-roadmap.md.
    test.skip(browserName === "firefox", "axe crashes Firefox on this step");
    await trySample(page, "Broken budget");
    await expectNoAxeViolations(page);
    await switchToDark(page);
    await expectNoAxeViolations(page);
  });

  test("Verify a valid file shows that it is ready", async ({ page }) => {
    await trySample(page, "Town budget");
    await expect(page.locator("#review-status-heading")).toHaveText(
      "Everything looks good"
    );
    await expect(page.getByText(/All 25 rows checked/)).toBeVisible();
    await expect(problems(page)).toHaveCount(0);
  });

  test("Verify closing the file goes back to the upload step", async ({
    page,
  }) => {
    await trySample(page, "Town budget");
    await page.getByRole("button", { name: "Close file" }).click();
    await expect(
      page.getByRole("button", { name: "Choose a file" })
    ).toBeVisible();
    await expect(page.locator("#review-status-heading")).toHaveCount(0);
  });

  test("Verify changing a column's role checks the file again", async ({
    page,
  }) => {
    await trySample(page, "Town budget");
    await page.getByRole("combobox", { name: "Role of FY2026" }).click();
    await page.getByRole("option", { name: "Level 4" }).click();

    await expect(page.locator("#review-status-heading")).toContainText(
      "to fix before importing"
    );
    await expect(
      page.getByRole("combobox", { name: "Role of FY2026" })
    ).toHaveText("Level 4");
  });

  test("Verify right to left is suggested for the Arabic sample", async ({
    page,
  }) => {
    await trySample(page, "Town budget in Arabic");
    await expect(
      page.getByRole("radio", { name: "Right to left" })
    ).toBeChecked();
    await expect(
      page.getByRole("region", { name: "File preview" })
    ).toHaveAttribute("dir", "rtl");
    await expect(page.locator("html")).toHaveAttribute("dir", "ltr");

    await page.getByRole("radio", { name: "Left to right" }).click();
    await expect(
      page.getByRole("region", { name: "File preview" })
    ).toHaveAttribute("dir", "ltr");
  });
});

test.describe("Explore: import", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/explore");
    await trySample(page, "Town budget");
    await page.getByLabel("Title").fill("Springfield budget");
    await page.getByRole("button", { name: "Import" }).click();
    await expect(
      page.getByRole("heading", { name: "Springfield budget" })
    ).toBeVisible();
  });

  test("Verify the summary shows totals and line items", async ({ page }) => {
    const toast = page.locator("[data-sonner-toast]");
    await expect(toast).toContainText("Imported Springfield budget");
    // Let the toast finish fading in, or axe measures it half transparent.
    await expect
      .poll(() =>
        toast.evaluate((element) => getComputedStyle(element).opacity)
      )
      .toBe("1");
    await expect(page.getByText("Revenue, FY2026")).toBeVisible();
    await expect(page.getByText("22,187,000")).toBeVisible();
    await expect(page.getByText("Line items")).toBeVisible();
    await expect(page.locator("dd").last()).toHaveText("25");
    await expectNoAxeViolations(page);
  });

  test("Verify the dataset survives a reload until cleared", async ({
    page,
  }) => {
    await page.reload();
    await expect(
      page.getByRole("heading", { name: "Springfield budget" })
    ).toBeVisible();

    await page.getByRole("button", { name: "Upload another file" }).click();
    await expect(
      page.getByRole("button", { name: "Choose a file" })
    ).toBeVisible();
    await page.reload();
    await expect(
      page.getByRole("button", { name: "Choose a file" })
    ).toBeVisible();
  });

  test("Verify the JSON download holds the dataset", async ({ page }) => {
    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("button", { name: "Download JSON" }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe("springfield-budget.json");

    const dataset = JSON.parse(
      readFileSync((await download.path()) ?? "", "utf-8")
    );
    expect(dataset.meta).toMatchObject({
      direction: "ltr",
      levelNames: ["Fund", "Department", "Program"],
      periods: ["FY2024", "FY2025", "FY2026"],
      title: "Springfield budget",
    });
    expect(dataset.trees.revenue.values.FY2026).toBe(22187000);
  });
});
