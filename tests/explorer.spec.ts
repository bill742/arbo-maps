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
const chart = (page: Page) =>
  page.getByRole("figure", { name: "Budget chart" });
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
      "Share",
      "Change from FY2025",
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
    await expect(road).toContainText("+50,000 (+4.0%)");

    await breadcrumb(page).getByRole("button", { name: "Expenses" }).click();
    await expect(heading(page)).toHaveText("Expenses");
    await expect(page).toHaveURL(/\/explore$/);
  });

  test("Verify a line item opens its details in place", async ({ page }) => {
    await importSample(page, "town-budget.csv");
    await drill(page, "General Fund");
    await drill(page, "Public Works");
    const button = table(page).getByRole("button", {
      exact: true,
      name: "Road Maintenance",
    });
    await expect(button).toHaveAttribute("aria-expanded", "false");
    await button.focus();
    await page.keyboard.press("Enter");
    await expect(button).toHaveAttribute("aria-expanded", "true");
    await expect(
      table(page).getByText("Paving and pothole repair")
    ).toBeVisible();
    await expect(table(page).getByText("Row in your file")).toBeVisible();
    await expect(table(page).getByRole("definition").last()).toHaveText("2");

    await page.keyboard.press("Enter");
    await expect(table(page).getByText("Row in your file")).toHaveCount(0);
  });

  test("Verify columns sort, and the sort is kept while drilling down", async ({
    page,
  }) => {
    const csv = [
      "Fund,Program,FY2025,FY2026",
      "General,Roads,10,20",
      "General,Parks,10,30",
      "General,Snow,10,",
      "General,Library,10,5",
    ];
    await importCsv(page, "sort.csv", Buffer.from(csv.join("\n")));
    await drill(page, "General");
    // Firefox crashes on allInnerTexts() here; see "Known issues" in
    // context/features/00-roadmap.md.
    const names = table(page).locator("tbody tr td:first-child");
    const header = table(page).getByRole("columnheader").nth(1);
    const sortButton = header.getByRole("button");
    await expect(names).toHaveText(["Roads", "Parks", "Snow", "Library"]);

    await sortButton.click();
    await expect(header).toHaveAttribute("aria-sort", "descending");
    await expect(names).toHaveText(["Parks", "Roads", "Library", "Snow"]);
    await sortButton.click();
    await expect(header).toHaveAttribute("aria-sort", "ascending");
    await expect(names).toHaveText(["Library", "Roads", "Parks", "Snow"]);

    await breadcrumb(page).getByRole("button", { name: "Total" }).click();
    await expect(heading(page)).toHaveText("Total");
    await expect(header).toHaveAttribute("aria-sort", "ascending");
    await drill(page, "General");
    await sortButton.focus();
    await page.keyboard.press("Enter");
    await expect(header).not.toHaveAttribute("aria-sort");
    await expect(names).toHaveText(["Roads", "Parks", "Snow", "Library"]);
  });

  test("Verify change is left out for the oldest period", async ({ page }) => {
    await importSample(page, "town-budget.csv");
    await page.getByRole("combobox", { name: "Period" }).click();
    await page.getByRole("option", { name: "FY2024" }).click();
    await expect(table(page).getByRole("columnheader")).toHaveText([
      "Fund",
      "FY2024",
      "Share",
    ]);
  });

  test("Verify a file with the newest year first compares the right way", async ({
    page,
  }) => {
    const csv = "Fund,FY2026,FY2025\nParks,150,100\nRoads,50,100";
    await importCsv(page, "newest.csv", Buffer.from(csv));
    await expect(table(page).getByRole("columnheader").nth(3)).toHaveText(
      "Change from FY2025"
    );
    const parks = table(page).getByRole("row", { name: /Parks/ });
    await expect(parks).toContainText("75.0%");
    await expect(parks).toContainText("+50 (+50.0%)");
  });

  test("Verify the chart drills down, and its middle goes back up", async ({
    page,
  }) => {
    await importSample(page, "town-budget.csv");
    // At the top there is nowhere to go up to.
    await expect(
      chart(page).getByRole("button", { name: /Back to/ })
    ).toHaveCount(0);
    // A real click, in the middle of the slice's band.
    const slice = chart(page).getByRole("button", { name: /^General Fund, / });
    await slice.scrollIntoViewIfNeeded();
    const point = await slice.evaluate((path: SVGPathElement) => {
      const matrix = path.getScreenCTM();
      if (!matrix) throw new Error("The slice isn't on screen");
      const inside = new DOMPoint(81, 0).matrixTransform(matrix);
      return { x: inside.x, y: inside.y };
    });
    await page.mouse.click(point.x, point.y);
    await expect(heading(page)).toHaveText("General Fund");
    await expect(page).toHaveURL(/#node=general-fund$/);

    const publicWorks = chart(page).getByRole("button", {
      name: /^Public Works, /,
    });
    await publicWorks.focus();
    await page.keyboard.press("Enter");
    await expect(heading(page)).toHaveText("Public Works");
    await expect(heading(page)).toBeFocused();
    await expect(
      chart(page).getByRole("button", {
        name: "Road Maintenance, 1,300,000, 67.3%",
      })
    ).toBeVisible();

    await chart(page)
      .getByRole("button", { name: /Back to General Fund/ })
      .click();
    await expect(heading(page)).toHaveText("General Fund");
    await page.goBack();
    await expect(heading(page)).toHaveText("Public Works");
  });

  test("Verify a line item's slice opens its details in the table", async ({
    page,
  }) => {
    await importSample(page, "town-budget.csv");
    await drill(page, "General Fund");
    await drill(page, "Public Works");
    const slice = chart(page).getByRole("button", { name: /^Snow Removal, / });
    await slice.focus();
    await page.keyboard.press("Space");
    await expect(table(page).getByText("Plowing and salt")).toBeInViewport();
    await expect(slice).toHaveAttribute("aria-expanded", "true");
    await expect(
      table(page).getByRole("button", { name: "Snow Removal" })
    ).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.press("Space");
    await expect(table(page).getByText("Plowing and salt")).toHaveCount(0);
  });

  test("Verify the chart and table highlight each other", async ({ page }) => {
    await importSample(page, "town-budget.csv");
    await drill(page, "General Fund");
    await drill(page, "Public Works");
    const slice = (name: RegExp) => chart(page).getByRole("button", { name });
    const row = table(page).getByRole("row", { name: /Snow Removal/ });

    await row.hover();
    await expect(slice(/^Road Maintenance, /)).toHaveClass(/opacity-35/);
    await expect(slice(/^Snow Removal, /)).not.toHaveClass(/opacity-35/);
    await expect(chart(page).getByText("410K")).toBeVisible();

    await page.mouse.move(0, 0);
    await expect(chart(page).getByText("1.9M")).toBeVisible();
    await slice(/^Snow Removal, /).focus();
    await expect(row).toHaveClass(/(^| )bg-muted( |$)/);
  });

  test("Verify small items are grouped as Other and can be opened", async ({
    page,
  }) => {
    const rows = Array.from({ length: 10 }, (_, index) => `Item ${index},10`);
    await importCsv(
      page,
      "many.csv",
      Buffer.from(`Fund,FY2026\n${rows.join("\n")}`)
    );
    const slices = chart(page).locator("path[role=button]");
    const other = chart(page).getByRole("button", {
      name: "Other, 3 smaller items, 30, 30.0%",
    });
    await expect(slices).toHaveCount(8);
    await other.focus();
    await page.keyboard.press("Enter");
    await expect(slices).toHaveCount(3);
    await expect(chart(page)).toBeFocused();
    await expect(heading(page)).toHaveText("Total");

    await chart(page)
      .getByRole("button", { name: /Back to the larger items/ })
      .click();
    await expect(slices).toHaveCount(8);
  });

  test("Verify the chart with negative amounts, and with nothing to draw", async ({
    page,
  }) => {
    const csv = "Fund,FY2025,FY2026\nTaxes,100,-5\nRefunds,-20,-20";
    await importCsv(page, "negative.csv", Buffer.from(csv));
    await expect(page.getByText("There's no chart here")).toBeVisible();
    await page.getByRole("combobox", { name: "Period" }).click();
    await page.getByRole("option", { name: "FY2025" }).click();
    await expect(chart(page).locator("path[role=button]")).toHaveCount(1);
    await expect(
      chart(page).getByRole("button", { exact: true, name: "Taxes, 100" })
    ).toBeVisible();
    await expect(
      chart(page).getByText("Negative amounts are only in the table.")
    ).toBeVisible();
  });

  test("Verify slices move between levels, but not with reduced motion", async ({
    page,
  }) => {
    await importSample(page, "town-budget.csv");
    // Counts how often the slices are redrawn after a level opens.
    const redraws = async (name: string) => {
      await page.evaluate(() => {
        const state = window as unknown as { redraws: number };
        state.redraws = 0;
        new MutationObserver((changes) => {
          state.redraws += changes.length;
        }).observe(document.body, { attributeFilter: ["d"], subtree: true });
      });
      await drill(page, name);
      await page.waitForTimeout(700);
      return page.evaluate(
        () => (window as unknown as { redraws: number }).redraws
      );
    };
    expect(await redraws("General Fund")).toBeGreaterThan(3);
    await page.reload();
    await page.emulateMedia({ reducedMotion: "reduce" });
    expect(await redraws("Public Works")).toBe(0);
  });

  test("Verify a jump down several levels plays each one", async ({ page }) => {
    await importSample(page, "national-budget.csv");
    // Notes which levels' slices were on screen, and when the table changed.
    await page.evaluate(() => {
      const state = window as unknown as { shown: string[] };
      state.shown = [];
      const watch = () => {
        const layers = document.querySelectorAll("figure svg > g > g");
        const last = layers.length - 1;
        layers.forEach((layer, index) => {
          const hidden =
            index === last
              ? layer.getAttribute("opacity") === "0"
              : layer.getAttribute("display") === "none";
          const name = `${index + 1} of ${layers.length}`;
          if (!hidden && state.shown.at(-1) !== name) state.shown.push(name);
        });
        requestAnimationFrame(watch);
      };
      watch();
    });
    await page.evaluate(() => {
      window.location.hash =
        "#node=health/public-health/disease-prevention/immunization";
    });
    await expect(heading(page)).toHaveText("Immunization");
    await expect(heading(page)).toBeFocused();
    await expect
      .poll(() =>
        page.evaluate(() => (window as unknown as { shown: string[] }).shown)
      )
      .toEqual(["1 of 1", "1 of 4", "2 of 4", "3 of 4", "4 of 4"]);
    // The levels passed are gone, and the slices work.
    await chart(page)
      .getByRole("button", { name: /^Childhood vaccines, / })
      .press("Enter");
    await expect(table(page).getByText("Row in your file")).toBeVisible();
    await breadcrumb(page).getByRole("button", { name: "Expenses" }).click();
    await expect(
      table(page).getByRole("button", { exact: true, name: "Health" })
    ).toBeFocused();
  });

  test("Verify a link to a line item opens it in its level", async ({
    page,
  }) => {
    // More rows than are shown at first, with the item near the end.
    const rows = Array.from(
      { length: 800 },
      (_, index) => `Parks,Item ${index},${index + 1}`
    );
    const csv = ["Fund,Item,FY2026", "Roads,Paving,5", ...rows].join("\n");
    await importCsv(page, "items.csv", Buffer.from(csv));
    await page.goto("/explore#node=parks/item-700");
    const expectItem = async () => {
      await expect(heading(page)).toHaveText("Parks");
      await expect(breadcrumb(page).getByRole("listitem")).toHaveText([
        "Total",
        "Parks",
      ]);
      const item = table(page).getByRole("button", {
        exact: true,
        name: "Item 700",
      });
      await expect(item).toHaveAttribute("aria-expanded", "true");
      await expect(item).toBeFocused();
      await expect(item).toBeInViewport();
      await expect(table(page).getByText("Row in your file")).toBeInViewport();
      await expect(chart(page)).toBeVisible();
    };
    await expectItem();
    await page.reload();
    await expectItem();
  });

  test("Verify going up returns to the row it came from", async ({ page }) => {
    const rows = Array.from(
      { length: 80 },
      (_, index) => `Fund ${index},Part,${index + 1}`
    );
    const csv = ["Fund,Item,FY2026", ...rows].join("\n");
    await importCsv(page, "funds.csv", Buffer.from(csv));
    const row = table(page).getByRole("button", {
      exact: true,
      name: "Fund 70",
    });
    await drill(page, "Fund 70");
    await expect(heading(page)).toBeInViewport();

    await breadcrumb(page).getByRole("button", { name: "Total" }).click();
    await expect(row).toBeFocused();
    await expect(row).toBeInViewport();

    await drill(page, "Fund 70");
    await page.goBack();
    await expect(row).toBeFocused();
    await expect(row).toBeInViewport();

    // From the chart, the chart stays in view instead.
    await drill(page, "Fund 70");
    await chart(page)
      .getByRole("button", { name: /Back to Total/ })
      .click();
    await expect(heading(page)).toHaveText("Total");
    await expect(heading(page)).toBeFocused();
    await expect(chart(page)).toBeInViewport();
    await expect(row).not.toBeInViewport();
  });

  for (const direction of ["ltr", "rtl"] as const) {
    test(`Verify the breadcrumb stays in view on a phone (${direction})`, async ({
      page,
    }) => {
      await page.setViewportSize({ height: 700, width: 375 });
      await importSample(page, "national-budget.csv");
      if (direction === "rtl") {
        await page.getByRole("radio", { name: "Right to left" }).click();
      }
      await page.evaluate(() => {
        window.location.hash =
          "#node=health/public-health/disease-prevention/immunization";
      });
      await expect(heading(page)).toHaveText("Immunization");
      const current = breadcrumb(page).locator("[aria-current]");
      await table(page).getByRole("button").last().scrollIntoViewIfNeeded();
      await expect(current).toBeInViewport({ ratio: 0.99 });
      const header = await page.getByRole("banner").boundingBox();
      const trail = await breadcrumb(page).boundingBox();
      if (!header || !trail) throw new Error("Nothing to measure");
      expect(Math.abs(trail.y - header.height)).toBeLessThan(3);
      expect(trail.height).toBeLessThan(50);
      expect(
        await page.evaluate(
          () =>
            document.documentElement.scrollWidth -
            document.documentElement.clientWidth
        )
      ).toBe(0);
    });
  }

  test("Verify the trend chart selects periods", async ({ page }) => {
    await importSample(page, "town-budget.csv");
    await drill(page, "General Fund");
    await drill(page, "Public Works");
    const trend = page.getByRole("figure", { name: "Public Works over time" });
    const bar = (name: RegExp) => trend.getByRole("button", { name });
    await expect(trend.getByRole("button")).toHaveCount(3);
    await expect(bar(/^FY2026, 1,932,000, change \+/)).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    // Focus shows a period's amount; pressing selects it everywhere.
    await bar(/^FY2024/).focus();
    await expect(trend.locator("p")).toContainText("FY2024");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/period=FY2024/);
    await expect(bar(/^FY2024/)).toHaveAttribute("aria-pressed", "true");
    await expect(bar(/^FY2024/)).toBeFocused();
    await expect(page.getByRole("combobox", { name: "Period" })).toHaveText(
      "FY2024"
    );
    await expect(table(page).getByRole("columnheader").nth(1)).toHaveText(
      "FY2024"
    );
    await expect(
      chart(page).getByRole("button", { name: /^Road Maintenance, 1,200,000/ })
    ).toBeVisible();

    // A line item has its own, in its details.
    await table(page).getByRole("button", { name: "Road Maintenance" }).click();
    await table(page)
      .getByRole("figure", { name: "Road Maintenance over time" })
      .getByRole("button", { name: /^FY2025, 1,250,000/ })
      .click();
    await expect(page).toHaveURL(/period=FY2025/);
    await expect(table(page).getByText("Row in your file")).toBeVisible();
    await page.goBack();
    await expect(bar(/^FY2024/)).toHaveAttribute("aria-pressed", "true");
  });

  test("Verify trends with gaps, negative amounts and one period", async ({
    page,
  }) => {
    // Newest first in the file, oldest first in the chart.
    const csv = "Fund,2026,2025,2024\nRoads,50,,-20\nParks,10,5,30";
    await importCsv(page, "gaps.csv", Buffer.from(csv));
    await table(page).getByRole("button", { name: "Roads" }).click();
    const roads = page.getByRole("figure", { name: "Roads over time" });
    for (const [index, name] of [
      "2024, -20",
      "2025, No data",
      "2026, 50",
    ].entries()) {
      await expect(roads.getByRole("button").nth(index)).toHaveAccessibleName(
        name
      );
    }
    await expect(roads.locator("rect")).toHaveCount(2);
    const boxes = await Promise.all(
      [0, 1].map((index) => roads.locator("rect").nth(index).boundingBox())
    );
    const [negative, positive] = boxes;
    if (!negative || !positive) throw new Error("The bars have no boxes");
    expect(negative.y).toBeGreaterThanOrEqual(positive.y + positive.height - 1);

    await page.getByRole("button", { name: "Upload another file" }).click();
    await importCsv(page, "one.csv", Buffer.from("Fund,2026\nRoads,50"));
    await expect(chart(page)).toBeVisible();
    await expect(page.getByRole("figure", { name: /over time/ })).toHaveCount(
      0
    );
  });

  for (const direction of ["ltr", "rtl"] as const) {
    test(`Verify many periods scroll to the selected one (${direction})`, async ({
      page,
    }) => {
      await page.setViewportSize({ height: 800, width: 375 });
      const months = Array.from({ length: 24 }, (_, index) => `M${index + 1}`);
      const amounts = months.map((_, index) => 100 + index);
      const csv = `Fund,${months.join(",")}\nRoads,${amounts.join(",")}`;
      await importCsv(page, "months.csv", Buffer.from(csv));
      if (direction === "rtl") {
        await page.getByRole("radio", { name: "Right to left" }).click();
      }
      const trend = page.getByRole("figure", { name: "Total over time" });
      const last = trend.getByRole("button").last();
      await trend.scrollIntoViewIfNeeded();
      await expect(last).toHaveAttribute("aria-pressed", "true");
      await expect(last).toBeInViewport({ ratio: 0.99 });
      await expect(trend.getByRole("button").first()).not.toBeInViewport();
      const [previous, selected] = await Promise.all([
        trend.getByRole("button").nth(22).boundingBox(),
        last.boundingBox(),
      ]);
      if (!previous || !selected) throw new Error("The bars have no boxes");
      expect(selected.x > previous.x).toBe(direction === "ltr");
      expect(
        await page.evaluate(
          () =>
            document.documentElement.scrollWidth -
            document.documentElement.clientWidth
        )
      ).toBe(0);
    });
  }

  test("Verify the whole row is clickable", async ({ page }) => {
    await importSample(page, "town-budget.csv");
    const row = table(page).getByRole("row", { name: /General Fund/ });
    // In the middle, clear of the header and the toast.
    await row.evaluate((element) =>
      element.scrollIntoView({ block: "center" })
    );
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
    await expect(page.getByText("22,187,000").first()).toBeVisible();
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
    await expect(page.getByText("Shares aren't shown here")).toBeVisible();
    await expect(page.getByText("Showing 500 of 1202 rows")).toBeVisible();
    await page.getByRole("button", { name: "Show more" }).click();
    await expect(page.getByText("Showing 1000 of 1202 rows")).toBeVisible();
    await page.getByRole("button", { name: "Show more" }).click();
    await expect(table(page).locator("tbody tr")).toHaveCount(1202);
    await expect(page.getByRole("button", { name: "Show more" })).toHaveCount(
      0
    );
  });

  test("Verify the explorer has no accessibility issues", async ({
    browserName,
    page,
  }) => {
    // axe crashes Playwright's Firefox here, as on the review step. See
    // "Known issues" in context/features/00-roadmap.md.
    test.skip(browserName === "firefox", "axe crashes Firefox on this page");
    await importSample(page, "rtl-town-budget-arabic.csv");
    await drill(page, "الصندوق العام");
    // The toast fades in and out, and axe would measure it half transparent.
    await page.reload();
    await expect(heading(page)).toHaveText("الصندوق العام");
    await drill(page, "الأشغال العامة");
    await table(page).getByRole("button", { name: "صيانة الطرق" }).click();
    await expect(table(page).getByText("Row in your file")).toBeVisible();
    await expectNoAxeViolations(page);

    const themeToggle = page.locator("#themeToggle");
    await themeToggle.click();
    await expect(page.locator("html")).toHaveClass(/dark/);
    await themeToggle.blur();
    await expect(page.getByRole("tooltip")).toHaveCount(0);
    await expectNoAxeViolations(page);
  });
});
