import type {
  BudgetDataset,
  BudgetNode,
  BudgetTreeKey,
  DisplayDirection,
} from "@/types/budget";

import { readAmount } from "./amount";
import type { DetectedColumn } from "./detect-columns";
import type { CsvRow, ParsedCsv } from "./parse";

export interface BuildOptions {
  /** Defaults to now. Passed in by tests so output is repeatable. */
  createdAt?: string;
  /** ISO 4217 code, if the user gives one. A "$" alone can't tell USD from CAD. */
  currency?: string;
  direction?: DisplayDirection;
  title: string;
}

/** What each tree's top node is called. */
export const ROOT_NAMES: Record<BudgetTreeKey, string> = {
  all: "Total",
  expense: "Expenses",
  revenue: "Revenue",
};

/** Joins slugs into a node id, as in "general-fund/public-works". */
const ID_SEPARATOR = "/";
/** Used when a name has no letters or digits to make a slug from. */
const FALLBACK_SLUG = "item";

/** A node while rows are added; turned into a `BudgetNode` at the end. */
interface Draft {
  children: Map<string, Draft>;
  code?: string;
  description?: string;
  name: string;
  notes?: string;
  /** Amounts from the row that ends at this node, if any. */
  own?: Record<string, number>;
  row?: number;
  slug: string;
  /** The children's slugs, kept so a new child's slug is checked in one step. */
  slugs: Set<string>;
}

interface Mapping {
  code?: DetectedColumn;
  description?: DetectedColumn;
  levels: DetectedColumn[];
  notes?: DetectedColumn;
  periods: DetectedColumn[];
  type?: DetectedColumn;
}

const toMapping = (columns: DetectedColumn[]): Mapping => {
  const reserved = (key: DetectedColumn["reserved"]) =>
    columns.find((column) => column.reserved === key);
  return {
    code: reserved("code"),
    description: reserved("description"),
    levels: columns
      .filter((column) => column.role === "level")
      .sort((a, b) => (a.level ?? 0) - (b.level ?? 0)),
    notes: reserved("notes"),
    periods: columns.filter((column) => column.role === "period"),
    type: reserved("type"),
  };
};

const cell = (row: CsvRow, column?: DetectedColumn) =>
  column ? (row.cells[column.index] ?? "") : "";

/**
 * A URL-safe slug that keeps letters and digits in any script, so Arabic or
 * accented names stay readable: "Parks & Recreation" becomes
 * "parks-recreation".
 */
export const slugify = (name: string) =>
  name
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "") || FALLBACK_SLUG;

/** A slug no sibling uses yet: "parks", then "parks-2", "parks-3". */
const uniqueSlug = (parent: Draft, name: string) => {
  const base = slugify(name);
  let slug = base;
  for (let count = 2; parent.slugs.has(slug); count += 1) {
    slug = `${base}-${count}`;
  }
  parent.slugs.add(slug);
  return slug;
};

/** The child with this name (any case), created in file order if it's new. */
const childOf = (parent: Draft, name: string) => {
  const key = name.toLowerCase();
  let child = parent.children.get(key);
  if (!child) {
    child = {
      children: new Map(),
      name,
      slug: uniqueSlug(parent, name),
      slugs: new Set(),
    };
    parent.children.set(key, child);
  }
  return child;
};

/** The row's amounts by period; blank and unreadable cells are left out. */
const readAmounts = (row: CsvRow, periods: DetectedColumn[]) => {
  const amounts: Record<string, number> = {};
  for (const column of periods) {
    const result = readAmount(cell(row, column));
    if (result.kind === "amount") amounts[column.name] = result.value;
  }
  return amounts;
};

/** Which tree a row goes in, or null when its Type isn't one we know. */
const treeKey = (row: CsvRow, type?: DetectedColumn): BudgetTreeKey | null => {
  if (!type) return "all";
  const value = cell(row, type).toLowerCase();
  return value === "expense" || value === "revenue" ? value : null;
};

/** The row's names, or null when the first is missing or a level is skipped. */
const namesOf = (row: CsvRow, levels: DetectedColumn[]) => {
  const names = levels.map((column) => cell(row, column));
  const depth = names.indexOf("");
  const filled = depth === -1 ? names : names.slice(0, depth);
  const skipped = depth !== -1 && names.slice(depth).some((name) => name);
  return filled.length === 0 || skipped ? null : filled;
};

/** Adds one row: walks or creates its path and stores its amounts and details. */
const addRow = (
  root: Draft,
  row: CsvRow,
  names: string[],
  mapping: Mapping
) => {
  const node = names.reduce(childOf, root);
  const amounts = readAmounts(row, mapping.periods);
  // A repeated line item is a validation error; if one gets here, add it in.
  node.own = node.own ? addValues(node.own, amounts) : amounts;
  node.row ??= row.row;
  node.code ||= cell(row, mapping.code) || undefined;
  node.description ||= cell(row, mapping.description) || undefined;
  node.notes ||= cell(row, mapping.notes) || undefined;
};

/** Sums by period. Drops floating-point noise, so 0.1 + 0.2 is 0.3. */
const addValues = (
  total: Record<string, number>,
  more: Record<string, number>
) => {
  const sum = { ...total };
  for (const [period, value] of Object.entries(more)) {
    sum[period] = Number(((sum[period] ?? 0) + value).toPrecision(15));
  }
  return sum;
};

/**
 * Turns a draft into a node. A line item keeps its own amounts; a parent's are
 * the sum of its children, so a subtotal row's own amounts are not used (the
 * validator already warned if they don't match).
 */
const finish = (draft: Draft, path: string[], slugs: string[]): BudgetNode => {
  const children = [...draft.children.values()].map((child) =>
    finish(child, [...path, child.name], [...slugs, child.slug])
  );
  const isLeaf = children.length === 0;
  const node: BudgetNode = {
    children,
    id: slugs.join(ID_SEPARATOR),
    level: path.length,
    name: draft.name,
    path,
    values: isLeaf
      ? (draft.own ?? {})
      : children.reduce<Record<string, number>>(
          (sum, child) => addValues(sum, child.values),
          {}
        ),
  };
  if (draft.code) node.code = draft.code;
  if (draft.description) node.description = draft.description;
  if (draft.notes) node.notes = draft.notes;
  if (isLeaf && draft.row !== undefined) node.source = { row: draft.row };
  return node;
};

/**
 * Builds the dataset the tables and charts read: one tree per type (or one
 * tree called `all` when there's no Type column), with every parent's values
 * worked out from its line items. A period with no data is left out rather
 * than counted as 0. Ids are slugs of each path, so the same file always gives
 * the same ids. Run `validateCsv` first: rows it reports as errors (no name, a
 * skipped level, an unknown Type) are left out here.
 * @param parsed - From `parseCsvText`
 * @param columns - The column roles, from `detectColumns` or the user's mapping
 * @param options - The dataset's title, display direction and currency
 * @returns The dataset, with only the trees the file has
 */
export const buildDataset = (
  parsed: Pick<ParsedCsv, "rows">,
  columns: DetectedColumn[],
  options: BuildOptions
): BudgetDataset => {
  const mapping = toMapping(columns);
  const drafts = new Map<BudgetTreeKey, Draft>();

  for (const row of parsed.rows) {
    const key = treeKey(row, mapping.type);
    const names = namesOf(row, mapping.levels);
    if (!key || !names) continue;
    let root = drafts.get(key);
    if (!root) {
      root = {
        children: new Map(),
        name: ROOT_NAMES[key],
        slug: "",
        slugs: new Set(),
      };
      drafts.set(key, root);
    }
    addRow(root, row, names, mapping);
  }

  const trees: BudgetDataset["trees"] = {};
  for (const [key, root] of drafts) trees[key] = finish(root, [], []);

  return {
    meta: {
      createdAt: options.createdAt ?? new Date().toISOString(),
      ...(options.currency ? { currency: options.currency } : {}),
      direction: options.direction ?? "ltr",
      levelNames: mapping.levels.map((column) => column.name),
      periods: mapping.periods.map((column) => column.name),
      title: options.title,
    },
    trees,
  };
};
