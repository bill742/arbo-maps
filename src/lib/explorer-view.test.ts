import { describe, expect, it } from "vitest";

import type { BudgetDataset, BudgetNode } from "@/types/budget";

import {
  hashWith,
  hashWithoutView,
  isViewHash,
  resolveView,
  treeKeys,
} from "./explorer-view";

const node = (
  id: string,
  values: Record<string, number>,
  children: BudgetNode[] = []
): BudgetNode => ({
  children,
  id,
  level: id ? id.split("/").length : 0,
  name: id || "Root",
  path: id ? id.split("/") : [],
  values,
});

const DATASET: BudgetDataset = {
  meta: {
    createdAt: "2026-12-22T00:00:00.000Z",
    direction: "ltr",
    levelNames: ["Fund", "Department"],
    periods: ["FY2025", "FY2026", "FY2027"],
    title: "Test",
  },
  trees: {
    expense: node("", { FY2025: 1, FY2026: 3 }, [
      node("general", { FY2025: 1, FY2026: 3 }, [
        node("general/parks", { FY2025: 1, FY2026: 3 }),
      ]),
      node("صندوق", { FY2026: 0 }),
    ]),
    revenue: node("", { FY2025: 5 }, [node("taxes", { FY2025: 5 })]),
  },
};

const view = (hash: string, dataset = DATASET) => resolveView(dataset, hash);

describe("resolveView", () => {
  it("defaults to the first tree's root and its latest period with data", () => {
    expect(view("")).toMatchObject({ period: "FY2026", tree: "expense" });
    expect(view("")?.node.id).toBe("");
    expect(view("#type=revenue")?.period).toBe("FY2025");
  });

  it("defaults to the latest year when the file lists the newest first", () => {
    const periods = [...DATASET.meta.periods].reverse();
    const newestFirst = { ...DATASET, meta: { ...DATASET.meta, periods } };
    expect(view("", newestFirst)?.period).toBe("FY2026");
  });

  it("restores a full view", () => {
    const result = view("#type=expense&period=FY2025&node=general/parks");
    expect(result?.node.id).toBe("general/parks");
    expect(result?.period).toBe("FY2025");
    expect(result?.trail.map(({ id }) => id)).toEqual([
      "",
      "general",
      "general/parks",
    ]);
  });

  it("falls back to the closest parent that exists", () => {
    expect(view("#node=general/gone/deeper")?.node.id).toBe("general");
    expect(view("#node=gone")?.node.id).toBe("");
  });

  it("ignores a type or period the dataset doesn't have", () => {
    expect(view("#type=all&period=FY1999")).toMatchObject({
      period: "FY2026",
      tree: "expense",
    });
    expect(view("#type=constructor")?.tree).toBe("expense");
  });

  it("keeps a period that has no data when it is asked for", () => {
    expect(view("#period=FY2027")?.period).toBe("FY2027");
  });

  it("returns null for a dataset with no trees", () => {
    expect(view("", { ...DATASET, trees: {} })).toBeNull();
  });
});

describe("treeKeys", () => {
  it("lists only the trees the dataset has, expenses first", () => {
    expect(treeKeys(DATASET)).toEqual(["expense", "revenue"]);
  });
});

describe("hashWith", () => {
  it("sets a node with readable slashes and keeps other parameters", () => {
    expect(hashWith("#ref=x&period=FY2025", { node: "general/parks" })).toBe(
      "#ref=x&period=FY2025&node=general/parks"
    );
  });

  it("removes the node at the root", () => {
    expect(hashWith("#node=general", { node: "" })).toBe("");
  });

  it("goes back to the root when the tree changes", () => {
    expect(hashWith("#period=FY2025&node=general", { tree: "revenue" })).toBe(
      "#period=FY2025&type=revenue"
    );
  });

  it("round-trips names in any script and with symbols", () => {
    const hash = hashWith("", { node: "صندوق", period: "Q1 & Q2 +1%" });
    expect(view(hash)?.node.id).toBe("صندوق");
    expect(new URLSearchParams(hash.slice(1)).get("period")).toBe(
      "Q1 & Q2 +1%"
    );
  });
});

describe("hashWithoutView", () => {
  it("removes only the view", () => {
    expect(hashWithoutView("#type=expense&period=a&node=b&ref=x")).toBe(
      "#ref=x"
    );
    expect(hashWithoutView("#node=b")).toBe("");
  });
});

describe("isViewHash", () => {
  it("tells a view from an empty fragment or a section link", () => {
    expect(isViewHash("#node=general")).toBe(true);
    expect(isViewHash("#ref=x&period=FY2026")).toBe(true);
    expect(isViewHash("#main")).toBe(false);
    expect(isViewHash("")).toBe(false);
  });
});
