import { expect, test } from "@playwright/test";

const SAMPLES = [
  { file: "town-budget.csv", header: "Type,Fund,Department,Program" },
  { file: "national-budget.csv", header: "Type,Code,Ministry,Department" },
  { file: "research-grant.csv", header: "Category,Item,Notes" },
  { file: "rtl-town-budget-arabic.csv", header: "Type,الصندوق,الإدارة" },
  { file: "broken-budget.csv", header: "Type,Fund,Department,Program" },
];

test.describe("Sample CSV files", () => {
  for (const { file, header } of SAMPLES) {
    test(`Verify ${file} downloads as UTF-8 CSV`, async ({ request }) => {
      const response = await request.get(`/samples/${file}`);

      expect(response.status()).toBe(200);
      expect(response.headers()["content-type"]).toContain("text/csv");

      const text = await response.text();
      expect(text.startsWith(header)).toBe(true);
      expect(text.trim().split("\n").length).toBeGreaterThan(1);
    });
  }
});
