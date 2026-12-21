import { RESERVED_COLUMNS, type ReservedColumn } from "@/lib/csv-format";

import { readAmount } from "./amount";
import type { ParsedCsv } from "./parse";

export type ColumnRole = "ignored" | "level" | "period" | "reserved";

export interface DetectedColumn {
  /** Position in the file, 0-based. */
  index: number;
  /** For a level: 1 is the broadest. */
  level?: number;
  name: string;
  /** For a reserved column: which one. */
  reserved?: ReservedColumn;
  role: ColumnRole;
}

/**
 * Above this share of amounts among a column's non-blank cells, it's a period.
 * A majority rather than all, so one mistyped amount is reported as a bad cell
 * instead of turning the whole column into a level.
 */
const PERIOD_THRESHOLD = 0.5;

const findReserved = (name: string): ReservedColumn | undefined => {
  const wanted = name.trim().toLowerCase();
  return (Object.keys(RESERVED_COLUMNS) as ReservedColumn[]).find(
    (key) => RESERVED_COLUMNS[key].toLowerCase() === wanted
  );
};

/** First pass: reserved by name, otherwise period or text by content. */
const classify = (
  name: string,
  cells: string[]
): Pick<DetectedColumn, "reserved" | "role"> => {
  const reserved = findReserved(name);
  if (reserved) return { reserved, role: "reserved" };

  const filled = cells.filter((cell) => cell !== "");
  if (filled.length === 0) return { role: "ignored" };

  const amounts = filled.filter(
    (cell) => readAmount(cell).kind === "amount"
  ).length;
  return {
    role: amounts / filled.length > PERIOD_THRESHOLD ? "period" : "level",
  };
};

/**
 * Guesses each column's role. Reserved names (Type, Code, Description, Notes)
 * win; mostly-number columns are periods; text columns before the first period
 * are levels, numbered from the left. Empty columns, and text columns after the
 * periods, are ignored. The user can correct any guess in the mapping step.
 * @param parsed - The header and rows from `parseCsvText`
 * @returns One entry per header column, in file order
 */
export const detectColumns = (
  parsed: Pick<ParsedCsv, "header" | "rows">
): DetectedColumn[] => {
  const names = parsed.header?.cells ?? [];
  const columns = names.map((name, index) => ({
    index,
    name,
    ...classify(
      name,
      parsed.rows.map((row) => row.cells[index] ?? "")
    ),
  }));

  const firstPeriod = columns.findIndex((column) => column.role === "period");
  let level = 0;
  return columns.map((column): DetectedColumn => {
    if (column.role !== "level") return column;
    if (firstPeriod !== -1 && column.index > firstPeriod) {
      return { ...column, role: "ignored" };
    }
    level += 1;
    return { ...column, level };
  });
};
