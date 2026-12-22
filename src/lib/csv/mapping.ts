import {
  MAX_LEVELS,
  RESERVED_COLUMNS,
  type ReservedColumn,
} from "@/lib/csv-format";
import type {
  BudgetDataset,
  BudgetNode,
  BudgetTreeKey,
  DisplayDirection,
} from "@/types/budget";

import type { DetectedColumn } from "./detect-columns";
import type { ParsedCsv } from "./parse";

/**
 * What a column can be set to in the mapping step, as one value per menu
 * item: "level-2", "period", "reserved-notes" or "ignored".
 */
export type RoleChoice =
  "ignored" | "period" | `level-${number}` | `reserved-${ReservedColumn}`;

export interface RoleOption {
  label: string;
  value: RoleChoice;
}

/** Every choice, in menu order: levels, period, the reserved columns, ignore. */
export const ROLE_OPTIONS: readonly RoleOption[] = [
  ...Array.from({ length: MAX_LEVELS }, (_, index) => ({
    label: `Level ${index + 1}`,
    value: `level-${index + 1}` as RoleChoice,
  })),
  { label: "Period (amounts)", value: "period" },
  ...(Object.keys(RESERVED_COLUMNS) as ReservedColumn[]).map((key) => ({
    label: RESERVED_COLUMNS[key],
    value: `reserved-${key}` as RoleChoice,
  })),
  { label: "Ignore", value: "ignored" },
];

/** Scripts written right to left. */
const RTL_LETTER =
  /[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}\p{Script=Nko}]/gu;
const LETTER = /\p{L}/gu;
/** Rows sampled when suggesting a direction; enough to tell, cheap on big files. */
const DIRECTION_SAMPLE_ROWS = 200;

/**
 * The menu value for a column's current role.
 * @param column - A detected or mapped column
 * @returns Its role as a `RoleChoice`
 */
export const choiceOf = (column: DetectedColumn): RoleChoice => {
  if (column.role === "level") return `level-${column.level ?? 1}`;
  if (column.role === "reserved" && column.reserved) {
    return `reserved-${column.reserved}`;
  }
  return column.role === "period" ? "period" : "ignored";
};

const withChoice = (
  column: DetectedColumn,
  choice: RoleChoice
): DetectedColumn => {
  const base = { index: column.index, name: column.name };
  if (choice.startsWith("level-")) {
    return { ...base, level: Number(choice.slice(6)), role: "level" };
  }
  if (choice.startsWith("reserved-")) {
    return {
      ...base,
      reserved: choice.slice(9) as ReservedColumn,
      role: "reserved",
    };
  }
  return { ...base, role: choice === "period" ? "period" : "ignored" };
};

/** Renumbers levels 1, 2, 3… in their chosen order, closing any gaps. */
const compactLevels = (columns: DetectedColumn[]) => {
  const order = columns
    .filter((column) => column.role === "level")
    .sort((a, b) => (a.level ?? 0) - (b.level ?? 0) || a.index - b.index)
    .map((column) => column.index);
  return columns.map((column) =>
    column.role === "level"
      ? { ...column, level: order.indexOf(column.index) + 1 }
      : column
  );
};

/**
 * Sets one column's role. A level number or reserved role can only belong to
 * one column, so the column that had it takes this column's old role: the two
 * swap. Levels are then renumbered with no gaps.
 * @param columns - Every column, in file order
 * @param index - The position of the column to change
 * @param choice - Its new role
 * @returns A new array of columns
 */
export const applyChoice = (
  columns: DetectedColumn[],
  index: number,
  choice: RoleChoice
): DetectedColumn[] => {
  const target = columns.find((column) => column.index === index);
  if (!target) return columns;
  const previous = choiceOf(target);
  const unique = choice !== "period" && choice !== "ignored";
  return compactLevels(
    columns.map((column) => {
      if (column.index === index) return withChoice(column, choice);
      if (unique && choiceOf(column) === choice) {
        return withChoice(column, previous);
      }
      return column;
    })
  );
};

/**
 * Suggests right to left when most letters in the level names are in a
 * right-to-left script, such as Arabic or Hebrew.
 * @param parsed - The parsed file
 * @param columns - The column roles
 * @returns "rtl" or "ltr"
 */
export const suggestDirection = (
  parsed: Pick<ParsedCsv, "rows">,
  columns: DetectedColumn[]
): DisplayDirection => {
  const levels = columns.filter((column) => column.role === "level");
  const text = [
    ...levels.map((column) => column.name),
    ...parsed.rows
      .slice(0, DIRECTION_SAMPLE_ROWS)
      .flatMap((row) => levels.map((column) => row.cells[column.index] ?? "")),
  ].join(" ");
  const letters = text.match(LETTER)?.length ?? 0;
  const rtl = text.match(RTL_LETTER)?.length ?? 0;
  return letters > 0 && rtl / letters > 0.5 ? "rtl" : "ltr";
};

/**
 * A readable default title: "town-budget.csv" becomes "Town budget".
 * @param fileName - The uploaded file's name
 * @returns The title, or "Untitled dataset" when nothing is left
 */
export const titleFromFileName = (fileName: string) => {
  const words = fileName
    .replace(/\.[^.]+$/, "")
    .replace(/[-_]+/g, " ")
    .trim();
  return words
    ? `${words.charAt(0).toUpperCase()}${words.slice(1)}`
    : "Untitled dataset";
};

export interface TreeSummary {
  key: BudgetTreeKey;
  name: string;
  /** The latest period with data, if any has data. */
  period?: string;
  total?: number;
}

/** Counts a tree's line items: the nodes with no children. */
const countLeaves = (node: BudgetNode): number =>
  node.children.length === 0
    ? 1
    : node.children.reduce((sum, child) => sum + countLeaves(child), 0);

/**
 * What the import summary shows: each tree's total for its latest period
 * with data, and the number of line items.
 * @param dataset - The imported dataset
 * @returns One summary per tree, and the line item count
 */
export const summarizeDataset = (dataset: BudgetDataset) => {
  const trees: TreeSummary[] = [];
  let lineItems = 0;
  for (const [key, root] of Object.entries(dataset.trees)) {
    if (!root) continue;
    lineItems += countLeaves(root);
    const period = [...dataset.meta.periods]
      .reverse()
      .find((candidate) => root.values[candidate] !== undefined);
    trees.push({
      key: key as BudgetTreeKey,
      name: root.name,
      period,
      total: period ? root.values[period] : undefined,
    });
  }
  return { lineItems, trees };
};
