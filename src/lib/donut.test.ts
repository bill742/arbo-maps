import { describe, expect, it } from "vitest";

import type { BudgetNode } from "@/types/budget";

import {
  buildDonut,
  donutMoves,
  OTHER_ID,
  slicePath,
  startSpan,
} from "./donut";

const child = (id: string, a: number, b = a): BudgetNode => ({
  children: [],
  id,
  level: 1,
  name: id,
  path: [id],
  values: { A: a, B: b },
});

const parent = (children: BudgetNode[], id = ""): BudgetNode => ({
  ...child(id, 0),
  children,
});

const donut = (children: BudgetNode[], otherDepth = 0, period = "A", id = "") =>
  buildDonut({
    node: parent(children, id),
    otherDepth,
    period,
    tree: "expense",
  });

const ids = ({ slices }: ReturnType<typeof donut>) =>
  slices.map(({ id }) => id);

const many = (count: number, value = 1) =>
  Array.from({ length: count }, (_, index) => child(`item-${index}`, value));

describe("buildDonut", () => {
  it("orders slices from largest to smallest around the whole ring", () => {
    const result = donut([child("a", 10), child("b", 30), child("c", 60)]);
    expect(ids(result)).toEqual(["c", "b", "a"]);
    expect(result.total).toBe(100);
    expect(result.slices[0].startAngle).toBe(0);
    expect(result.slices[2].endAngle).toBeCloseTo(2 * Math.PI);
  });

  it("leaves out amounts that aren't above 0", () => {
    expect(ids(donut([child("a", 5), child("b", -5), child("c", 0)]))).toEqual([
      "a",
    ]);
    expect(donut([child("a", -5)]).slices).toEqual([]);
  });

  it("groups small items only when there are at least two", () => {
    expect(ids(donut([child("a", 100), child("b", 1), child("c", 1)]))).toEqual(
      ["a", OTHER_ID]
    );
    expect(ids(donut([child("a", 100), child("b", 1)]))).toEqual(["a", "b"]);
  });

  it("shows 8 items, or 7 and Other when there are more", () => {
    expect(donut(many(8)).slices).toHaveLength(8);
    const nine = donut(many(9));
    expect(nine.slices).toHaveLength(8);
    expect(nine.slices[7]).toMatchObject({ id: OTHER_ID, value: 2 });
    expect(nine.slices[7].color).toBeUndefined();
  });

  it("opens Other, as far as it goes", () => {
    const items = many(20);
    expect(ids(donut(items, 1))[0]).toBe("item-7");
    expect(donut(items, 2).slices.map(({ id }) => id)).toEqual(
      items.slice(14).map(({ id }) => id)
    );
    expect(donut(items, 9).otherDepth).toBe(2);
  });

  it("handles thousands of equal items", () => {
    const result = donut(many(5000));
    expect(result.slices).toHaveLength(8);
    expect(result.total).toBe(5000);
  });

  it("never repeats a color, and keeps it when the period changes", () => {
    const items = [child("a", 60, 20), child("b", 40, 50), child("c", 5, 30)];
    const colors = (period: string) =>
      Object.fromEntries(
        donut(items, 0, period).slices.map(({ color, id }) => [id, color])
      );
    expect(ids(donut(items, 0, "A"))).not.toEqual(ids(donut(items, 0, "B")));
    expect(colors("A")).toEqual(colors("B"));

    const used = donut(many(30), 1).slices.map(({ color }) => color);
    expect(new Set(used).size).toBe(used.length);
  });
});

describe("startSpan", () => {
  const top = donut([child("a", 50), child("b", 50)]);
  const below = donut([child("b/x", 50)], 0, "A", "b");

  it("opens from the slice that was clicked", () => {
    const [start, end] = startSpan(top, below) ?? [];
    expect(start).toBeCloseTo(Math.PI);
    expect(end).toBeCloseTo(2 * Math.PI);
  });

  it("closes from a ring filled by the slice we came from", () => {
    const span = startSpan(below, top) ?? undefined;
    expect(slicePath(top.slices[1], span)).toBe(
      slicePath({ endAngle: 2 * Math.PI, startAngle: 0 })
    );
  });

  it("goes in and out of Other", () => {
    const closed = donut(many(20));
    const open = donut(many(20), 1);
    expect(startSpan(closed, open)?.[0]).toBeCloseTo(
      closed.slices[7].startAngle
    );
    expect(startSpan(open, closed)).not.toBeNull();
  });

  it("doesn't move between unrelated donuts", () => {
    expect(startSpan(top, { ...below, tree: "revenue" })).toBeNull();
    expect(startSpan(top, top)).toBeNull();
    expect(startSpan(donut([], 0, "A", "bb"), below)).toBeNull();
  });
});

describe("donutMoves", () => {
  const top = donut([child("a", 50), child("b", 50)]);
  const middle = donut([child("b/x", 50)], 0, "A", "b");
  const deep = donut([child("b/x/y", 50)], 0, "A", "b/x");
  const played = (...args: Parameters<typeof donutMoves>) =>
    donutMoves(...args).map((move) => move.donut.nodeId);

  it("opens each level in turn on the way down", () => {
    expect(played(top, [middle], deep)).toEqual(["b", "b/x"]);
    expect(played(top, [], middle)).toEqual(["b"]);
  });

  it("takes one step up, however far", () => {
    expect(played(deep, [], top)).toEqual([""]);
  });

  it("doesn't replay the levels passed when only Other opens", () => {
    const closed = donut(many(20), 0, "A", "b/x");
    const open = donut(many(20), 1, "A", "b/x");
    expect(played(closed, [middle], open)).toEqual(["b/x"]);
    expect(played(closed, [middle], closed)).toEqual([]);
  });

  it("doesn't move from another tree", () => {
    expect(played({ ...top, tree: "revenue" }, [middle], deep)).toEqual([]);
  });
});
