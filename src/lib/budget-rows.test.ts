import { describe, expect, it } from "vitest";

import type { BudgetNode } from "@/types/budget";

import { budgetRows, nextSort, type Sort, sortRows } from "./budget-rows";

const leaf = (name: string, values: Record<string, number>): BudgetNode => ({
  children: [],
  id: name,
  level: 1,
  name,
  path: [name],
  values,
});

const parent = (children: BudgetNode[], values: Record<string, number>) => ({
  ...leaf("Root", values),
  children,
});

const NODE = parent(
  [
    leaf("Item 10", { A: 100, B: 150 }),
    leaf("Item 2", { A: 0, B: 50 }),
    leaf("New", { B: 200 }),
    leaf("Ended", { A: 100 }),
  ],
  { A: 200, B: 400 }
);

const names = (sort: Sort | null) =>
  sortRows(budgetRows(NODE, "B", "A"), sort).map(({ node }) => node.name);

describe("budgetRows", () => {
  it("works out share and change", () => {
    const [first, second, added, ended] = budgetRows(NODE, "B", "A");
    expect(first).toMatchObject({
      change: { amount: 50, ratio: 0.5 },
      share: 0.375,
      value: 150,
    });
    // From 0, so there is no percentage.
    expect(second.change).toEqual({ amount: 50 });
    expect(added.change).toBeUndefined();
    expect(added.share).toBe(0.5);
    expect(ended.change).toBeUndefined();
    expect(ended.share).toBeUndefined();
  });

  it("has no change without an earlier period", () => {
    expect(budgetRows(NODE, "A")[0].change).toBeUndefined();
  });

  it("leaves out every share when one amount is negative", () => {
    const node = parent([leaf("a", { A: 30 }), leaf("b", { A: -10 })], {
      A: 20,
    });
    expect(budgetRows(node, "A").map(({ share }) => share)).toEqual([
      undefined,
      undefined,
    ]);
  });

  it("leaves out shares of a total of 0", () => {
    expect(
      budgetRows(parent([leaf("a", { A: 0 })], { A: 0 }), "A")[0].share
    ).toBeUndefined();
  });

  it("gives no percentage from a negative amount, and no rounding noise", () => {
    const node = parent(
      [leaf("a", { A: -10, B: 5 }), leaf("b", { A: 0.1, B: 0.3 })],
      { A: -9.9, B: 5.3 }
    );
    const [a, b] = budgetRows(node, "B", "A");
    expect(a.change).toEqual({ amount: 15 });
    expect(b.change?.amount).toBe(0.2);
  });
});

describe("sortRows", () => {
  it("keeps the file's order without a sort", () => {
    expect(names(null)).toEqual(["Item 10", "Item 2", "New", "Ended"]);
  });

  it("sorts names with numbers in counting order", () => {
    expect(names({ descending: false, key: "name" })).toEqual([
      "Ended",
      "Item 2",
      "Item 10",
      "New",
    ]);
  });

  it("keeps rows with no data last in both directions", () => {
    expect(names({ descending: true, key: "value" })).toEqual([
      "New",
      "Item 10",
      "Item 2",
      "Ended",
    ]);
    expect(names({ descending: false, key: "value" })).toEqual([
      "Item 2",
      "Item 10",
      "New",
      "Ended",
    ]);
  });

  it("keeps the file's order for equal rows", () => {
    expect(names({ descending: true, key: "change" })).toEqual([
      "Item 10",
      "Item 2",
      "New",
      "Ended",
    ]);
  });
});

describe("nextSort", () => {
  it("goes through both directions and back to the file's order", () => {
    const first = nextSort(null, "value");
    expect(first).toEqual({ descending: true, key: "value" });
    const second = nextSort(first, "value");
    expect(second).toEqual({ descending: false, key: "value" });
    expect(nextSort(second, "value")).toBeNull();
  });

  it("starts names from A, and starts over on another column", () => {
    expect(nextSort({ descending: false, key: "value" }, "name")).toEqual({
      descending: false,
      key: "name",
    });
  });
});
