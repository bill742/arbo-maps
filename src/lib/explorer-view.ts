import { oldestFirst } from "@/lib/periods";
import type { BudgetDataset, BudgetNode, BudgetTreeKey } from "@/types/budget";

/**
 * What the explorer shows, kept in the URL fragment as
 * `#type=expense&period=FY2026&node=general-fund/public-works`. The table,
 * chart and breadcrumb all read the same view, so they can't disagree.
 *
 * It is a fragment, not a query string, because these names come from the
 * user's file, and browsers never send the fragment to the server.
 */
export interface ExplorerView {
  /**
   * The line item the URL points at. It has nothing below it, so its level is
   * shown, with the item open in the table.
   */
  item?: BudgetNode;
  /** The level shown: the last node in `trail`. */
  node: BudgetNode;
  /** The selected period, or undefined when the dataset has none. */
  period?: string;
  /** From the root to `node`, for the breadcrumb. */
  trail: BudgetNode[];
  tree: BudgetTreeKey;
}

/** The parts of a view a click can change. An empty `node` is the root. */
export interface ViewChange {
  node?: string;
  period?: string;
  tree?: BudgetTreeKey;
}

const PARAMS = { node: "node", period: "period", tree: "type" } as const;
const TREE_ORDER: readonly BudgetTreeKey[] = ["expense", "revenue", "all"];
/** Joins slugs in a node id. */
const ID_SEPARATOR = "/";

/**
 * The trees a dataset has, in the order they're offered.
 * @param dataset - The imported dataset
 * @returns The keys, expenses first
 */
export const treeKeys = (dataset: BudgetDataset): BudgetTreeKey[] =>
  TREE_ORDER.filter((key) => dataset.trees[key]);

/** The fragment's parameters. */
const toParams = (hash: string) => new URLSearchParams(hash.replace(/^#/, ""));

/**
 * Whether a fragment holds a view, rather than being empty or pointing at a
 * section, such as the skip link's `#main`.
 * @param hash - The URL's fragment, with its "#"
 * @returns True when it sets any part of a view
 */
export const isViewHash = (hash: string) => {
  const params = toParams(hash);
  return Object.values(PARAMS).some((name) => params.has(name));
};

/** The latest period this tree has data for, or the last one if none has. */
const defaultPeriod = (root: BudgetNode, periods: string[]) =>
  oldestFirst(periods).findLast(
    (period) => root.values[period] !== undefined
  ) ?? oldestFirst(periods).at(-1);

/** Walks an id from the root, stopping at the closest parent that exists. */
const trailTo = (root: BudgetNode, id: string) => {
  const trail = [root];
  const slugs = id.split(ID_SEPARATOR);
  for (let depth = 1; depth <= slugs.length; depth += 1) {
    const childId = slugs.slice(0, depth).join(ID_SEPARATOR);
    const child = trail[depth - 1].children.find(
      ({ id: at }) => at === childId
    );
    if (!child) break;
    trail.push(child);
  }
  return trail;
};

/**
 * Works out what to show from the URL. A parameter that is missing or doesn't
 * match the dataset falls back: to the first tree, the latest period with
 * data, and the closest parent of the node that exists.
 * @param dataset - The imported dataset
 * @param hash - The URL's fragment, with its "#"
 * @returns The view, or null when the dataset has no trees
 */
export const resolveView = (
  dataset: BudgetDataset,
  hash: string
): ExplorerView | null => {
  const params = toParams(hash);
  const keys = treeKeys(dataset);
  const wanted = params.get(PARAMS.tree);
  const tree = keys.find((key) => key === wanted) ?? keys[0];
  const root = tree && dataset.trees[tree];
  if (!root) return null;

  const { periods } = dataset.meta;
  const period = params.get(PARAMS.period);
  const trail = trailTo(root, params.get(PARAMS.node) ?? "");
  const last = trail[trail.length - 1];
  const item =
    trail.length > 1 && last.children.length === 0 ? trail.pop() : undefined;
  return {
    item,
    node: trail[trail.length - 1],
    period:
      period !== null && periods.includes(period)
        ? period
        : defaultPeriod(root, periods),
    trail,
    tree,
  };
};

/** How the explorer got to a level, and where the reader should carry on. */
export interface Arrival {
  /** False for the first view, such as after a reload. */
  moved: boolean;
  /** The levels between the last one and this one, when going down several. */
  passing: BudgetNode[];
  /** The table row to land on. Without one, it's the level's heading. */
  rowId?: string;
}

/**
 * Whether two views show the same level, and the same line item in it.
 * @param a - A view
 * @param b - Another view
 * @returns False when the level, item or tree differs
 */
export const isSamePlace = (a: ExplorerView | null, b: ExplorerView | null) =>
  a?.tree === b?.tree &&
  a?.node.id === b?.node.id &&
  a?.item?.id === b?.item?.id;

/**
 * Works out how one view leads to the next. Going up lands on the row of the
 * level it came from, and a link to a line item lands on that item.
 * @param from - The view before, or null at the start
 * @param to - The new view
 * @returns Where to land, and the levels passed on the way down
 */
export const arrivalAt = (
  from: ExplorerView | null,
  to: ExplorerView | null
): Arrival => {
  const start = { moved: from !== null, passing: [], rowId: to?.item?.id };
  if (!from || !to || from.tree !== to.tree) return start;

  const holds = (upper: ExplorerView, lower: ExplorerView) =>
    lower.trail[upper.trail.length - 1]?.id === upper.node.id;
  if (holds(from, to)) {
    return { ...start, passing: to.trail.slice(from.trail.length, -1) };
  }
  if (holds(to, from)) {
    return {
      ...start,
      rowId: start.rowId ?? from.trail[to.trail.length].id,
    };
  }
  return start;
};

/** The fragment, with slashes in node ids left readable. */
const toHash = (params: URLSearchParams) => {
  const query = params.toString().replaceAll("%2F", ID_SEPARATOR);
  return query ? `#${query}` : "";
};

/**
 * The fragment after a change. Changing the tree goes back to its root,
 * since node ids belong to one tree. Unrelated parameters are kept.
 * @param hash - The current fragment
 * @param change - What to change
 * @returns The new fragment, with its "#", or "" when nothing is left
 */
export const hashWith = (hash: string, change: ViewChange) => {
  const params = toParams(hash);
  if (change.tree !== undefined) {
    params.set(PARAMS.tree, change.tree);
    params.delete(PARAMS.node);
  }
  if (change.period !== undefined) params.set(PARAMS.period, change.period);
  if (change.node) params.set(PARAMS.node, change.node);
  else if (change.node === "") params.delete(PARAMS.node);
  return toHash(params);
};

/**
 * The fragment with the view removed, for when the dataset changes.
 * @param hash - The current fragment
 * @returns The new fragment, with its "#", or "" when nothing is left
 */
export const hashWithoutView = (hash: string) => {
  const params = toParams(hash);
  for (const name of Object.values(PARAMS)) params.delete(name);
  return toHash(params);
};
