/* eslint-disable no-console */
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

const NAV_LINKS = [
  { heading: "Explore", name: "Explore", path: "/explore" },
  { heading: "CSV format", name: "CSV format", path: "/docs/csv-format" },
];

test.describe("App shell navigation", () => {
  test("Verify the header nav reaches each page", async ({ page }) => {
    await page.setViewportSize({ height: 900, width: 1280 });

    for (const link of NAV_LINKS) {
      await page.goto("/");
      await page
        .getByRole("navigation", { name: "Main" })
        .getByRole("link", { name: link.name })
        .click();
      await expect(page).toHaveURL(new RegExp(`${link.path}$`));
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(
        link.heading
      );
    }
  });

  test("Verify the logo links home", async ({ page }) => {
    await page.goto("/explore");
    await page
      .getByRole("banner")
      .getByRole("link", { name: process.env.NEXT_PUBLIC_SITE_NAME })
      .click();
    await expect(page).toHaveURL(/\/$/);
  });

  test("Verify the mobile menu opens, navigates and closes", async ({
    page,
  }) => {
    await page.setViewportSize({ height: 812, width: 375 });
    await page.goto("/");

    await expect(page.getByRole("navigation", { name: "Main" })).toBeHidden();

    const openButton = page.getByRole("button", { name: "Open menu" });
    await openButton.click();
    await expect(openButton).toHaveAttribute("aria-expanded", "true");

    await page
      .getByRole("navigation", { name: "Menu" })
      .getByRole("link", { name: "CSV format" })
      .click();
    await expect(page).toHaveURL(/\/docs\/csv-format$/);
    await expect(openButton).toHaveAttribute("aria-expanded", "false");
  });

  test("Verify the footer links reach each page", async ({ page }) => {
    for (const link of NAV_LINKS) {
      await page.goto("/");
      await page
        .getByRole("navigation", { name: "Footer" })
        .getByRole("link", { name: link.name })
        .click();
      await expect(page).toHaveURL(new RegExp(`${link.path}$`));
    }
  });

  test("Verify the theme toggle switches between light and dark", async ({
    page,
  }) => {
    await page.goto("/explore");

    const html = page.locator("html");
    await expect(html).toHaveClass(/light/);
    await page.locator("#themeToggle").click();
    await expect(html).toHaveClass(/dark/);
  });

  test("Verify pages render in Geist", async ({ page }) => {
    await page.goto("/");

    for (const selector of ["body", "h1"]) {
      const fontFamily = await page
        .locator(selector)
        .first()
        .evaluate((element) => getComputedStyle(element).fontFamily);
      expect(fontFamily).toMatch(/Geist/);
    }
  });

  test("Verify one click leaves a dark system theme", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto("/explore");

    const html = page.locator("html");
    const themeToggle = page.locator("#themeToggle");
    await expect(html).toHaveClass(/dark/);
    await expect(themeToggle).toHaveAttribute(
      "aria-label",
      "Switch to light mode"
    );

    await themeToggle.click();
    await expect(html).toHaveClass(/light/);
  });
});

const PLACEHOLDER_PAGES = NAV_LINKS.filter((link) => link.path === "/explore");

test.describe("Placeholder pages", () => {
  for (const link of PLACEHOLDER_PAGES) {
    test(`Verify ${link.path} has metadata and no accessibility issues`, async ({
      page,
    }) => {
      await page.goto(link.path);

      console.log(`Checking ${link.path}`);

      expect(await page.title()).toBe(
        `${link.heading} | ${process.env.NEXT_PUBLIC_SITE_NAME}`
      );
      await expect(page.locator("main#main")).toHaveCount(1);
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
        "content",
        /noindex/
      );

      const lightResults = await new AxeBuilder({ page }).analyze();
      expect(lightResults.violations).toEqual([]);

      const themeToggle = page.locator("#themeToggle");
      await themeToggle.click();
      await expect(page.locator("html")).toHaveClass(/dark/);
      await themeToggle.blur();
      await expect(page.getByRole("tooltip")).toHaveCount(0);

      const darkResults = await new AxeBuilder({ page }).analyze();
      expect(darkResults.violations).toEqual([]);
    });
  }
});

test.describe("Document basics", () => {
  test("Verify the document is left to right", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
  });

  test("Verify the skip link appears on focus", async ({ page }) => {
    await page.goto("/");

    // Focus it directly: WebKit, like Safari, skips links on Tab by default.
    const skipLink = page.getByRole("link", { name: "Skip to main content" });
    await expect(skipLink).not.toBeInViewport();
    await skipLink.focus();
    await expect(skipLink).toBeInViewport();
  });
});

test.describe("Feedback", () => {
  test("Verify the toast region is mounted", async ({ page }) => {
    await page.goto("/");
    await expect(
      page.getByRole("region", { name: /Notifications/ })
    ).toBeAttached();
  });

  // The logo's transition, read once the stylesheet has applied its
  // `transition-transform` (the dev server can inject CSS after load).
  const logoTransition = async (page: Page) => {
    const logo = page
      .getByRole("banner")
      .getByRole("link", { name: process.env.NEXT_PUBLIC_SITE_NAME });
    await expect
      .poll(() =>
        logo.evaluate((element) => getComputedStyle(element).transitionProperty)
      )
      .toContain("transform");
    return logo.evaluate((element) =>
      parseFloat(getComputedStyle(element).transitionDuration)
    );
  };

  test("Verify transitions run by default", async ({ page }) => {
    await page.goto("/");
    expect(await logoTransition(page)).toBeGreaterThan(0.05);
  });

  test("Verify reduced motion turns transitions off", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    expect(await logoTransition(page)).toBeLessThan(0.001);
  });
});
