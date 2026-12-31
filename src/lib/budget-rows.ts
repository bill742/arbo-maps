import type { BudgetNode } from "@/types/budget";

export interface BudgetChange {
  amount: number;
  /** A fraction (0.04 is 4%). Left out when the earlier amount isn't above 0. */
  ratio?: number;
}

/** One row of the drill-down table. A value that can't be worked out is left out. */
export interface BudgetRow {
  change?: BudgetChange;
  node: BudgetNode;
  /** The fraction of the parent's total. */
  share?: number;
  value?: number;
}

export type SortKey = "change" | "name" | "share" | "value";

export interface Sort {
  descending: boolean;
  key: SortKey;
}

const NAME_ORDER = new Intl.Collator(undefined, { numeric: true });

/**
 * Whether a node's children include a negative amount. Shares of the total
 * would then be misleading: one item could be more than 100% of it.
 * @param node - The parent
 * @param period - The selected period
 * @returns True when any child's amount is below 0
 */
export const hasNegativeChild = (node: BudgetNode, period?: string) =>
  period !== undefined &&
  node.children.some((child) => (child.values[period] ?? 0) < 0);

/**
 * The difference between two amounts.
 * @param value - The later amount
 * @param earlier - The earlier amount
 * @returns The change, or undefined when either has no data
 */
export const changeOf = (value?: number, earlier?: number) => {
  if (value === undefined || earlier === undefined) return undefined;
  // Drops floating-point noise, so 0.3 - 0.1 is 0.2.
  const amount = Number((value - earlier).toPrecision(15));
  return earlier > 0 ? { amount, ratio: amount / earlier } : { amount };
};

/**
 * The rows for a node's children, in file order.
 * @param node - The parent
 * @param period - The selected period
 * @param earlier - The period to compare with, if there is one
 * @returns A row for each child
 */
export const budgetRows = (
  node: BudgetNode,
  period?: string,
  earlier?: string
): BudgetRow[] => {
  const total = period === undefined ? undefined : node.values[period];
  const canShare =
    total !== undefined && total > 0 && !hasNegativeChild(node, period);
  return node.children.map((child) => {
    const value = period === undefined ? undefined : child.values[period];
    return {
      change: changeOf(
        value,
        earlier === undefined ? undefined : child.values[earlier]
      ),
      node: child,
      share: canShare && value !== undefined ? value / total : undefined,
      value,
    };
  });
};

const sortValue = (row: BudgetRow, key: Exclude<SortKey, "name">) =>
  key === "change" ? row.change?.amount : row[key];

/**
 * Sorts rows. Rows with nothing in the column stay last in both directions,
 * and equal rows keep the file's order.
 * @param rows - In file order
 * @param sort - The column and direction, or null for the file's order
 * @returns The rows in their new order
 */
export const sortRows = (rows: BudgetRow[], sort: Sort | null) => {
  if (!sort) return rows;
  const { descending, key } = sort;
  const sign = descending ? -1 : 1;
  return [...rows].sort((a, b) => {
    if (key === "name") {
      return sign * NAME_ORDER.compare(a.node.name, b.node.name);
    }
    const left = sortValue(a, key);
    const right = sortValue(b, key);
    if (left === undefined || right === undefined) {
      return Number(left === undefined) - Number(right === undefined);
    }
    return sign * (left - right);
  });
};

/**
 * The sort after pressing a column's header: names start from A and amounts
 * from the largest, a second press reverses it, and a third goes back to the
 * file's order.
 * @param sort - The current sort
 * @param key - The column pressed
 * @returns The next sort, or null for the file's order
 */
export const nextSort = (sort: Sort | null, key: SortKey): Sort | null => {
  const startsDescending = key !== "name";
  if (sort?.key !== key) return { descending: startsDescending, key };
  return sort.descending === startsDescending
    ? { descending: !startsDescending, key }
    : null;
};
