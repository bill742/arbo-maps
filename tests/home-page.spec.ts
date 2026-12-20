import { expect, test } from "@playwright/test";

test.describe("Home page", () => {
  test("Verify the page renders inside the site shell", async ({ page }) => {
    await page.goto("/");

    await expect(page.getByRole("banner")).toBeVisible();
    await expect(page.getByRole("contentinfo")).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      process.env.NEXT_PUBLIC_SITE_NAME ?? ""
    );
  });

  test("Verify the landing page links to the explorer and CSV guide", async ({
    page,
  }) => {
    await page.goto("/");

    const main = page.getByRole("main");
    await expect(main.getByRole("link", { name: "Try it" })).toHaveAttribute(
      "href",
      "/explore"
    );
    await expect(
      main.getByRole("link", { name: "How to format your CSV" })
    ).toHaveAttribute("href", "/docs/csv-format");
  });

  test("Verify the skip link has a main content target", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("main#main")).toHaveCount(1);
  });
});
