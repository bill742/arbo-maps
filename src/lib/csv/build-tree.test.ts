import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { SAMPLE_FILES } from "@/lib/sample-files";
import type { BudgetNode } from "@/types/budget";

import { buildDataset, slugify } from "./build-tree";
import { detectColumns } from "./detect-columns";
import { parseCsvText } from "./parse";

const CREATED_AT = "2026-12-21T00:00:00.000Z";

const buildText = (text: string, title = "Test") => {
  const parsed = parseCsvText(text);
  return buildDataset(parsed, detectColumns(parsed), {
    createdAt: CREATED_AT,
    title,
  });
};

const readSample = (file: string) =>
  readFileSync(new URL(`../../../public/samples/${file}`, import.meta.url), {
    encoding: "utf-8",
  });

/** Finds a node by id anywhere in a tree. */
const find = (node: BudgetNode, id: string): BudgetNode | undefined =>
  node.id === id
    ? node
    : node.children
        .map((child) => find(child, id))
        .find((match) => match !== undefined);

const leaves = (node: BudgetNode): BudgetNode[] =>
  node.children.length === 0 ? [node] : node.children.flatMap(leaves);

/** Every parent's values equal the sum of its children's. */
const expectSums = (node: BudgetNode) => {
  if (node.children.length === 0) return;
  const sum: Record<string, number> = {};
  for (const child of node.children) {
    for (const [period, value] of Object.entries(child.values)) {
      sum[period] = (sum[period] ?? 0) + value;
    }
  }
  expect(node.values).toEqual(sum);
  node.children.forEach(expectSums);
};

describe("buildDataset on the town budget", () => {
  const dataset = buildText(readSample("town-budget.csv"), "Town budget");
  const expense = dataset.trees.expense as BudgetNode;

  it("fills in the meta", () => {
    expect(dataset.meta).toEqual({
      createdAt: CREATED_AT,
      direction: "ltr",
      levelNames: ["Fund", "Department", "Program"],
      periods: ["FY2024", "FY2025", "FY2026"],
      title: "Town budget",
    });
  });

  it("builds an expense and a revenue tree", () => {
    expect(Object.keys(dataset.trees)).toEqual(["expense", "revenue"]);
    expect(expense).toMatchObject({ id: "", level: 0, name: "Expenses" });
  });

  it("works out parent totals from the line items", () => {
    expect(find(expense, "general-fund/public-works")?.values).toEqual({
      FY2024: 1810000,
      FY2025: 1845000,
      FY2026: 1932000,
    });
    expectSums(expense);
    expectSums(dataset.trees.revenue as BudgetNode);
  });

  it("gives each node its path, level, id and source row", () => {
    expect(
      find(expense, "general-fund/public-works/road-maintenance")
    ).toMatchObject({
      description: "Paving and pothole repair",
      level: 3,
      name: "Road Maintenance",
      path: ["General Fund", "Public Works", "Road Maintenance"],
      source: { row: 2 },
    });
  });

  it("keeps a row that stops early as a line item", () => {
    expect(find(expense, "general-fund/library")).toMatchObject({
      children: [],
      description: "Main branch and outreach",
      level: 2,
      source: { row: 11 },
    });
  });

  it("keeps the file's order", () => {
    expect(
      find(expense, "general-fund")?.children.map((child) => child.name)
    ).toEqual([
      "Public Works",
      "Public Safety",
      "Education",
      "Library",
      "Parks and Recreation",
      "General Government",
    ]);
  });
});

describe("buildDataset on the other samples", () => {
  it.each(SAMPLE_FILES.filter((sample) => !sample.file.includes("broken")))(
    "keeps every line item of $file, with totals that add up",
    ({ file }) => {
      const text = readSample(file);
      const dataset = buildText(text);
      const rowCount = parseCsvText(text).rows.length;
      const trees = Object.values(dataset.trees);
      expect(trees.flatMap(leaves)).toHaveLength(rowCount);
      trees.forEach(expectSums);
    }
  );

  it("puts a file with no Type column in one tree", () => {
    const dataset = buildText(readSample("research-grant.csv"));
    expect(Object.keys(dataset.trees)).toEqual(["all"]);
    expect(dataset.trees.all?.name).toBe("Total");
    expect(dataset.trees.all?.children[0].children[0].notes).toBe("20% effort");
  });

  it("keeps codes, and Arabic names in ids", () => {
    const national = buildText(readSample("national-budget.csv"));
    expect(leaves(national.trees.expense as BudgetNode)[0].code).toBe(
      "10.1.1.1"
    );
    const arabic = buildText(readSample("rtl-town-budget-arabic.csv"));
    expect(arabic.trees.expense?.children[0].id).toBe("الصندوق-العام");
  });

  it("gives the same ids every time", () => {
    const text = readSample("national-budget.csv");
    expect(buildText(text).trees).toEqual(buildText(text).trees);
  });
});

describe("buildDataset rules", () => {
  it("leaves out periods with no data, and sums only those with data", () => {
    const dataset = buildText(
      "Fund,Dept,FY2025,FY2026\nParks,Trails,10,\nParks,Pools,,\n"
    );
    const parks = dataset.trees.all?.children[0];
    expect(parks?.values).toEqual({ FY2025: 10 });
    expect(parks?.children[1].values).toEqual({});
  });

  it("works out a subtotal row's values from the rows below it", () => {
    const dataset = buildText(
      "Fund,Dept,FY2026,Notes\nParks,,99,Subtotal\nParks,Trails,10,\nParks,Pools,20,\n"
    );
    const parks = dataset.trees.all?.children[0];
    expect(parks).toMatchObject({ notes: "Subtotal", values: { FY2026: 30 } });
    expect(parks?.source).toBeUndefined();
  });

  it("matches names without regard to case, keeping the first spelling", () => {
    const dataset = buildText("Fund,Dept,FY2026\nParks,A,1\nPARKS,B,2\n");
    expect(dataset.trees.all?.children).toHaveLength(1);
    expect(dataset.trees.all?.children[0].name).toBe("Parks");
  });

  it("keeps ids unique when two names make the same slug", () => {
    const dataset = buildText("Fund,FY2026\nParks & Rec,1\nParks Rec,2\n");
    expect(dataset.trees.all?.children.map((child) => child.id)).toEqual([
      "parks-rec",
      "parks-rec-2",
    ]);
  });

  it("adds decimals without floating-point noise", () => {
    const dataset = buildText("Fund,FY2026\nA,0.1\nB,0.2\n");
    expect(dataset.trees.all?.values).toEqual({ FY2026: 0.3 });
  });

  it("leaves out rows the validator reports", () => {
    const dataset = buildText(readSample("broken-budget.csv"));
    // Rows 3 (skipped level), 5 (unknown Type) and 7 (no name) are left out.
    expect(leaves(dataset.trees.expense as BudgetNode)).toHaveLength(2);
  });

  it("sets the direction and currency the user picks", () => {
    const parsed = parseCsvText("Fund,FY2026\nA,1\n");
    const { meta } = buildDataset(parsed, detectColumns(parsed), {
      currency: "CAD",
      direction: "rtl",
      title: "x",
    });
    expect(meta).toMatchObject({ currency: "CAD", direction: "rtl" });
  });
});

describe("slugify", () => {
  it.each([
    ["Parks & Recreation", "parks-recreation"],
    ["  Café  Municipal ", "café-municipal"],
    ["2024-25", "2024-25"],
    ["!!!", "item"],
  ])("turns %j into %j", (name, slug) => {
    expect(slugify(name)).toBe(slug);
  });
});
