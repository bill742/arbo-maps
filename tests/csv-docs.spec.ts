import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

import { FORMAT_RULES } from "../src/lib/csv-format";
import { SAMPLE_FILES } from "../src/lib/sample-files";

test.describe("CSV format guide", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/docs/csv-format");
  });

  test("Verify the guide renders and can be indexed", async ({ page }) => {
    expect(await page.title()).toBe(
      `CSV format | ${process.env.NEXT_PUBLIC_SITE_NAME}`
    );
    await expect(
      page.getByRole("heading", { level: 1, name: "CSV format" })
    ).toBeVisible();
    const robots = await page
      .locator('meta[name="robots"]')
      .getAttribute("content");
    expect(robots ?? "").not.toContain("noindex");
  });

  test("Verify the tree adds up the example rows", async ({ page }) => {
    const tree = page.getByRole("list", { name: /Example rows as trees/ });
    await expect(tree).toContainText("Expenses");
    await expect(tree).toContainText("7,610,000");
    await expect(tree).toContainText("Public Works");
    await expect(tree).toContainText("1,710,000");
    await expect(tree).toContainText("9,600,000");
  });

  test("Verify every format rule is listed with a fix", async ({ page }) => {
    const rules = page.locator("#rules li");
    await expect(rules).toHaveCount(FORMAT_RULES.length);
    for (const rule of FORMAT_RULES) {
      await expect(page.locator("#rules")).toContainText(rule.fix);
    }
  });

  test("Verify every sample link downloads", async ({ page, request }) => {
    for (const sample of SAMPLE_FILES) {
      const link = page.getByRole("link", { name: new RegExp(sample.title) });
      await expect(link.first()).toHaveAttribute(
        "href",
        `/samples/${sample.file}`
      );
      const response = await request.get(`/samples/${sample.file}`);
      expect(response.status()).toBe(200);
    }
  });

  test("Verify no horizontal scroll on a phone", async ({ page }) => {
    await page.setViewportSize({ height: 812, width: 375 });
    await page.goto("/docs/csv-format");
    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test("Verify no accessibility issues in light and dark", async ({ page }) => {
    const lightResults = await new AxeBuilder({ page }).analyze();
    expect(lightResults.violations).toEqual([]);

    await page.locator("#themeToggle").click();
    await expect(page.locator("html")).toHaveClass(/dark/);
    await page.locator("#themeToggle").blur();
    await expect(page.getByRole("tooltip")).toHaveCount(0);

    const darkResults = await new AxeBuilder({ page }).analyze();
    expect(darkResults.violations).toEqual([]);
  });
});
