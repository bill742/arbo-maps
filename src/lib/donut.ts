import { arc, pie } from "d3-shape";

import type { BudgetNode, BudgetTreeKey } from "@/types/budget";

/** How many chart colors there are (`--am-chart-1` to `-8`). */
const COLOR_COUNT = 8;
/** The most items shown by name when the rest are grouped as "Other". */
const MAX_NAMED = COLOR_COUNT - 1;
/** Items below this share of the donut are grouped. */
const SMALL_SHARE = 0.02;
const FULL_CIRCLE = 2 * Math.PI;
/** Radii in the chart's viewBox, which runs from -100 to 100. */
const INNER_RADIUS = 64;
const OUTER_RADIUS = 98;

/** The id of the "Other" slice. Node ids never contain a "#". */
export const OTHER_ID = "#other";

export interface DonutSlice {
  /** From 0 to 7, or undefined for "Other", which is gray. */
  color?: number;
  endAngle: number;
  id: string;
  /** One item, or everything grouped in "Other". */
  nodes: BudgetNode[];
  startAngle: number;
  value: number;
}

export interface Donut {
  nodeId: string;
  /** How many times "Other" has been opened. */
  otherDepth: number;
  slices: DonutSlice[];
  total: number;
  tree: BudgetTreeKey;
}

interface DonutOptions {
  node: BudgetNode;
  otherDepth: number;
  period?: string;
  tree: BudgetTreeKey;
}

const valueOf = (node: BudgetNode, period: string) => node.values[period] ?? 0;

/** Adds up amounts without floating-point noise. */
const sum = (values: number[]) =>
  Number(values.reduce((total, value) => total + value, 0).toPrecision(15));

/**
 * Splits items into those shown by name and those grouped as "Other". One
 * item is never grouped alone, since its own name says more than "Other".
 */
const group = (items: BudgetNode[], period: string) => {
  const total = sum(items.map((item) => valueOf(item, period)));
  const large = items.filter(
    (item) => valueOf(item, period) >= total * SMALL_SHARE
  ).length;
  const limit = items.length > COLOR_COUNT ? MAX_NAMED : COLOR_COUNT;
  // With nothing large, as in a long level of equal items, show the first few.
  const named = Math.min(large || MAX_NAMED, limit);
  return items.length - named < 2
    ? { named: items, other: [] }
    : { named: items.slice(0, named), other: items.slice(named) };
};

/** An item's positive amounts in every period. */
const allTime = (node: BudgetNode) =>
  sum(Object.values(node.values).map((value) => Math.max(value, 0)));

/**
 * Gives each item a color. It goes by the item's size over all periods, so an
 * item keeps its color when the period changes. An item outside the largest
 * few takes a color nobody else is using.
 */
const colorsFor = (named: BudgetNode[], siblings: BudgetNode[]) => {
  const totals = new Map(siblings.map((node) => [node.id, allTime(node)]));
  const ranked = [...siblings].sort(
    (a, b) => (totals.get(b.id) ?? 0) - (totals.get(a.id) ?? 0)
  );
  const preferred = new Map(
    ranked.slice(0, COLOR_COUNT).map((node, index) => [node.id, index])
  );
  const taken = new Set(named.map((node) => preferred.get(node.id)));
  const free = Array.from({ length: COLOR_COUNT }, (_, index) => index).filter(
    (index) => !taken.has(index)
  );
  return named.map((node) => preferred.get(node.id) ?? free.shift());
};

/**
 * The slices for a node's children, largest first. Items without a positive
 * amount have no slice.
 * @param options - The node, period and tree, and how many times "Other" is
 *   open (each time shows only the items that were grouped)
 * @returns The donut; it has no slices when nothing is above 0
 */
export const buildDonut = ({
  node,
  otherDepth,
  period,
  tree,
}: DonutOptions): Donut => {
  const empty = { nodeId: node.id, otherDepth: 0, slices: [], total: 0, tree };
  if (period === undefined) return empty;

  let items = node.children
    .filter((child) => valueOf(child, period) > 0)
    .sort((a, b) => valueOf(b, period) - valueOf(a, period));
  let split = group(items, period);
  let depth = 0;
  // Another period may group fewer items, so this can stop early.
  while (depth < otherDepth && split.other.length > 0) {
    items = split.other;
    split = group(items, period);
    depth += 1;
  }

  const colors = colorsFor(split.named, depth === 0 ? node.children : items);
  const parts: Omit<DonutSlice, "endAngle" | "startAngle">[] = split.named.map(
    (item, index) => ({
      color: colors[index],
      id: item.id,
      nodes: [item],
      value: valueOf(item, period),
    })
  );
  if (split.other.length > 0) {
    parts.push({
      id: OTHER_ID,
      nodes: split.other,
      value: sum(split.other.map((item) => valueOf(item, period))),
    });
  }

  const angles = pie<{ value: number }>()
    .sort(null)
    .value(({ value }) => value)(parts);
  return {
    ...empty,
    otherDepth: depth,
    slices: parts.map((part, index) => ({
      ...part,
      endAngle: angles[index].endAngle,
      startAngle: angles[index].startAngle,
    })),
    total: sum(parts.map(({ value }) => value)),
  };
};

const drawArc = arc<Pick<DonutSlice, "endAngle" | "startAngle">>()
  .innerRadius(INNER_RADIUS)
  .outerRadius(OUTER_RADIUS)
  .startAngle(({ startAngle }) => startAngle)
  .endAngle(({ endAngle }) => endAngle);

/** Where a whole donut sits on the ring while it moves, in radians. */
export type Span = readonly [start: number, end: number];

export const FULL_SPAN: Span = [0, FULL_CIRCLE];

/**
 * The SVG path of a slice.
 * @param slice - Its angles
 * @param span - Where the donut's start and end are drawn; anything outside
 *   the ring is cut off
 * @returns The path's `d`
 */
export const slicePath = (
  slice: Pick<DonutSlice, "endAngle" | "startAngle">,
  [start, end]: Span = FULL_SPAN
) => {
  const place = (angle: number) =>
    Math.min(
      FULL_CIRCLE,
      Math.max(0, start + ((end - start) * angle) / FULL_CIRCLE)
    );
  return (
    drawArc({
      endAngle: place(slice.endAngle),
      startAngle: place(slice.startAngle),
    }) ?? ""
  );
};

const isBelow = (id: string, ancestor: string) =>
  id !== ancestor && (ancestor === "" || id.startsWith(`${ancestor}/`));

const sliceHolding = (donut: Donut, id: string) =>
  donut.slices.find(({ nodes }) =>
    nodes.some((node) => node.id === id || isBelow(id, node.id))
  );

const otherSlice = (donut: Donut) =>
  donut.slices.find(({ id }) => id === OTHER_ID);

/** Starts inside the slice that was opened, then spreads around the ring. */
const opening = (slice?: DonutSlice): Span | null =>
  slice ? [slice.startAngle, slice.endAngle] : null;

/** Starts with the slice we came from filling the ring, then shrinks it. */
const closing = (slice?: DonutSlice): Span | null => {
  if (!slice) return null;
  const scale = FULL_CIRCLE / (slice.endAngle - slice.startAngle);
  const start = -slice.startAngle * scale;
  return [start, start + FULL_CIRCLE * scale];
};

/**
 * Where a donut starts from when it replaces another one.
 * @param from - The donut before
 * @param to - The new donut
 * @returns The new donut's first span, or null when the two aren't above or
 *   below each other, so nothing should move
 */
export const startSpan = (from: Donut, to: Donut): Span | null => {
  if (from.tree !== to.tree) return null;
  if (from.nodeId === to.nodeId) {
    if (to.otherDepth > from.otherDepth) return opening(otherSlice(from));
    if (to.otherDepth < from.otherDepth) return closing(otherSlice(to));
    return null;
  }
  if (isBelow(to.nodeId, from.nodeId)) {
    return opening(sliceHolding(from, to.nodeId));
  }
  if (isBelow(from.nodeId, to.nodeId)) {
    return closing(sliceHolding(to, from.nodeId));
  }
  return null;
};

/** One step of a transition: which donut moves, and where it starts. */
export interface DonutMove {
  donut: Donut;
  span: Span;
}

/**
 * The steps from one donut to another. Going down several levels opens each
 * one in turn; anything else is a single step.
 * @param from - The donut before
 * @param passing - The donuts of the levels in between, from the top
 * @param to - The new donut
 * @returns The steps in order, or none when nothing should move
 */
export const donutMoves = (
  from: Donut,
  passing: readonly Donut[],
  to: Donut
): DonutMove[] => {
  if (from.tree !== to.tree) return [];
  const between = passing.filter(({ nodeId }) => isBelow(nodeId, from.nodeId));
  const stops = [from, ...between, to];
  return stops.slice(1).flatMap((donut, index) => {
    const span = startSpan(stops[index], donut);
    return span ? [{ donut, span }] : [];
  });
};
