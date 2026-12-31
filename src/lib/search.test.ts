import { describe, expect, it } from "vitest";

import type { BudgetDataset, BudgetNode } from "@/types/budget";

import { matchParts, MAX_RESULTS, searchDataset } from "./search";

const node = (
  name: string,
  value: number | undefined,
  children: BudgetNode[] = [],
  extra: Partial<BudgetNode> = {}
): BudgetNode => ({
  children,
  id: name,
  level: 0,
  name,
  path: [],
  values: value === undefined ? {} : { A: value },
  ...extra,
});

const dataset = (trees: BudgetDataset["trees"]): BudgetDataset => ({
  meta: {
    createdAt: "",
    direction: "ltr",
    levelNames: [],
    periods: ["A"],
    title: "Test",
  },
  trees,
});

const TOWN = dataset({
  expense: node("Expenses", 100, [
    node("General Fund", 90, [
      node("Public Works", 60, [
        node("Road Maintenance", 40, [], {
          code: "10.4",
          description: "Paving and pothole repair",
        }),
        node("Winter roads", 50),
      ]),
      node("École", 5),
      node("صندوق المياه", 3),
      node("Unfunded road", undefined),
    ]),
  ]),
  revenue: node("Revenue", 80, [node("Road tolls", 45)]),
});

const find = (query: string) =>
  searchDataset(TOWN, query, "A").results.map((result) => result.node.name);

describe("searchDataset", () => {
  it("finds nothing for an empty search", () => {
    expect(searchDataset(TOWN, "  ", "A")).toMatchObject({
      results: [],
      total: 0,
    });
  });

  it("puts names that start with the search first, then larger amounts", () => {
    expect(find("road")).toEqual([
      "Road tolls",
      "Road Maintenance",
      "Winter roads",
      "Unfunded road",
    ]);
  });

  it("says which tree a result is in, and what is above it", () => {
    const { results } = searchDataset(TOWN, "maintenance", "A");
    expect(results[0]).toMatchObject({
      trail: ["Expenses", "General Fund", "Public Works"],
      tree: "expense",
    });
    expect(results[0].detail).toBeUndefined();
    expect(searchDataset(TOWN, "tolls", "A").results[0].tree).toBe("revenue");
  });

  it("matches words in any order, also in the levels above", () => {
    expect(find("maintenance road")).toEqual(["Road Maintenance"]);
    expect(find("public works road")).toEqual([
      "Winter roads",
      "Road Maintenance",
    ]);
    // The top level's name isn't part of every path.
    expect(find("expenses")).toEqual(["Expenses"]);
  });

  it("matches codes and descriptions, and says so", () => {
    const detail = (query: string) =>
      searchDataset(TOWN, query, "A").results[0].detail;
    expect(find("10.4")).toEqual(["Road Maintenance"]);
    expect(detail("10.4")).toBe("10.4");
    expect(detail("pothole")).toBe("Paving and pothole repair");
  });

  it("ignores accents and case, in any script", () => {
    expect(find("ecole")).toEqual(["École"]);
    expect(find("ÉCOLE")).toEqual(["École"]);
    expect(find("المياه")).toEqual(["صندوق المياه"]);
  });

  it("treats symbols as text", () => {
    expect(find(".*")).toEqual([]);
    expect(find("(")).toEqual([]);
  });

  it("lists a limited number and counts the rest", () => {
    const items = Array.from({ length: 50 }, (_, index) =>
      node(`Item ${index}`, index)
    );
    const { results, total } = searchDataset(
      dataset({ all: node("Total", 1, items) }),
      "item",
      "A"
    );
    expect(results).toHaveLength(MAX_RESULTS);
    expect(results[0].node.name).toBe("Item 49");
    expect(total).toBe(50);
  });
});

describe("matchParts", () => {
  const marked = (text: string, ...words: string[]) =>
    matchParts(text, words)
      .map((part) => (part.isMatch ? `[${part.text}]` : part.text))
      .join("");

  it("marks every match in the original text", () => {
    expect(marked("Road and roads", "road")).toBe("[Road] and [road]s");
    expect(marked("Public Works", "work", "pub")).toBe("[Pub]lic [Work]s");
    expect(marked("Parks", "road")).toBe("Parks");
  });

  it("keeps accents, however they are typed", () => {
    expect(marked("L'École", "ecole")).toBe("L'[École]");
    expect(marked("L'École".normalize("NFD"), "ecole").normalize("NFC")).toBe(
      "L'[École]"
    );
  });

  it("gives each part its place in the text", () => {
    expect(matchParts("a road", ["road"])).toEqual([
      { isMatch: false, start: 0, text: "a " },
      { isMatch: true, start: 2, text: "road" },
    ]);
  });
});
