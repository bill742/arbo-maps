/**
 * The Arbo Maps CSV format: the single source of truth for its rules.
 *
 * Phase 3's parser and validator enforce these values, and the
 * `/docs/csv-format` page explains them, so the two can't drift apart.
 * Background and decisions: context/features/02-csv-format-and-data-model.md.
 */

import type { BudgetType } from "@/types/budget";

/** Most hierarchy (text) columns a file can have, for example Fund > Department > Program. */
export const MAX_LEVELS = 6;

/** Fewest value (period) columns a file needs. */
export const MIN_PERIODS = 1;

/**
 * Optional columns with a fixed meaning. They are never treated as hierarchy
 * levels or periods. Header names match without regard to case or surrounding
 * spaces.
 */
export const RESERVED_COLUMNS = {
  code: "Code",
  description: "Description",
  notes: "Notes",
  type: "Type",
} as const;

export type ReservedColumn = keyof typeof RESERVED_COLUMNS;

/**
 * Accepted values in the `Type` column (case-insensitive). Without a `Type`
 * column, every row goes into a single tree.
 */
export const BUDGET_TYPES: readonly BudgetType[] = ["expense", "revenue"];

/** Delimiters detected automatically, most common first. */
export const DELIMITERS = [",", ";", "\t"] as const;

/** Files are read as UTF-8. A byte order mark (BOM) at the start is allowed. */
export const ENCODING = "utf-8";

/**
 * Symbols removed from amounts before they are read. Amounts are taken as
 * written: a file is assumed to use one currency, and no conversion happens.
 */
export const CURRENCY_SYMBOLS = ["$", "€", "£", "¥", "₹", "₪"] as const;

/**
 * How amounts may be written. The decimal separator is a period; commas and
 * spaces are thousands separators. A blank cell means "no data" for that
 * period, not 0 (decided 2026-12-21).
 */
export const AMOUNT_EXAMPLES: readonly {
  meaning: string;
  value: number | null;
  written: string;
}[] = [
  { meaning: "A plain number", value: 1200000, written: "1200000" },
  {
    meaning: "Thousands separators",
    value: 1200000,
    written: "1,200,000",
  },
  { meaning: "A currency symbol", value: 1200000, written: "$1,200,000" },
  { meaning: "Decimals", value: 1200.5, written: "1200.50" },
  { meaning: "A negative amount", value: -1200, written: "-1200" },
  {
    meaning: "A negative amount, accounting style",
    value: -1200,
    written: "(1,200)",
  },
  {
    meaning: "No data for this period (not 0)",
    value: null,
    written: "",
  },
];

/**
 * The rules a file must follow, in plain language. Phase 3 reports a
 * validation issue for each broken rule, pointing to the row and column.
 */
export const FORMAT_RULES: readonly {
  id: string;
  rule: string;
  severity: "error" | "warning";
}[] = [
  {
    id: "header",
    rule: "The first non-empty row is the header, and every column has a name.",
    severity: "error",
  },
  {
    id: "levels",
    rule: `Text columns, left to right, are the hierarchy levels from broadest to most detailed. A file has 1 to ${MAX_LEVELS} of them.`,
    severity: "error",
  },
  {
    id: "periods",
    rule: `Number columns are periods, such as years or quarters. A file has at least ${MIN_PERIODS}.`,
    severity: "error",
  },
  {
    id: "subtotals",
    rule: "Each row is one line item, and parent totals are worked out for you. A subtotal row is optional; if a file has one, it is checked against the sum of the rows below it.",
    severity: "warning",
  },
  {
    id: "no-gaps",
    rule: "A row can stop early (for example, a department with no programs), but can't skip a level.",
    severity: "error",
  },
  {
    id: "names",
    rule: "Every row has a name in at least the first level.",
    severity: "error",
  },
  {
    id: "duplicates",
    rule: "Each line item appears once. Two rows with the same names at every level are a mistake.",
    severity: "error",
  },
  {
    id: "amounts",
    rule: "Amounts are numbers, written in one of the accepted ways. Leave a cell blank when there is no data.",
    severity: "error",
  },
  {
    id: "type",
    rule: `If there is a Type column, each row is ${BUDGET_TYPES.join(" or ")}.`,
    severity: "error",
  },
];
