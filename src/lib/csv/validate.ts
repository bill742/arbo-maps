import {
  BUDGET_TYPES,
  FORMAT_RULES,
  MAX_FILE_BYTES,
  MAX_LEVELS,
  MIN_PERIODS,
} from "@/lib/csv-format";
import type { ValidationIssue } from "@/types/budget";

import { readAmount } from "./amount";
import type { DetectedColumn } from "./detect-columns";
import type { CsvRow, ParsedCsv } from "./parse";

/** Most issues returned. The rest are counted, so the report stays readable. */
export const MAX_ISSUES = 200;

export interface ValidationResult {
  /** Every error, including any past the cap. Import needs this to be 0. */
  errorCount: number;
  /** The first `MAX_ISSUES` issues, file-wide ones first, then by row. */
  issues: ValidationIssue[];
  /** How many issues were left out of `issues`. */
  omitted: number;
  warningCount: number;
}

type RuleId = (typeof FORMAT_RULES)[number]["id"];

/** Subtotals are compared to the cent, so rounding in the file isn't flagged. */
const SUBTOTAL_TOLERANCE = 0.005;
const KEY_SEPARATOR = "\u0000";
const AMOUNT_FORMAT = new Intl.NumberFormat("en-US");

/** An issue for a broken format rule, with the rule's fix appended. */
const ruleIssue = (
  id: RuleId,
  problem: string,
  where: Pick<ValidationIssue, "column" | "row" | "value"> = {}
): ValidationIssue => {
  const rule = FORMAT_RULES.find((candidate) => candidate.id === id);
  return {
    ...where,
    message: rule ? `${problem} ${rule.fix}` : problem,
    severity: rule?.severity ?? "error",
  };
};

/** A spreadsheet column letter: 0 is A, 26 is AA. */
const columnLetter = (index: number): string =>
  (index >= 26 ? columnLetter(Math.floor(index / 26) - 1) : "") +
  String.fromCharCode(65 + (index % 26));

/** The header name, or "Column F" when the header cell is blank. */
export const columnLabel = (column: DetectedColumn) =>
  column.name || `Column ${columnLetter(column.index)}`;

const formatSize = (bytes: number) =>
  `${(bytes / 1024 / 1024).toFixed(1).replace(/\.0$/, "")} MB`;

/**
 * Checks a file's size before it is read, so a huge file isn't loaded.
 * @param bytes - The file's size, from `File.size`
 * @returns An error if the file is over `MAX_FILE_BYTES`, otherwise null
 */
export const checkFileSize = (bytes: number): ValidationIssue | null =>
  bytes > MAX_FILE_BYTES
    ? {
        message: `The file is ${formatSize(bytes)}, and the limit is ${formatSize(MAX_FILE_BYTES)}. Split it into smaller files, or remove columns you don't need.`,
        severity: "error",
      }
    : null;

/** File-wide problems: no rows, unnamed or repeated headers, level and period counts. */
const checkColumns = (
  parsed: Pick<ParsedCsv, "header" | "rows">,
  columns: DetectedColumn[]
): ValidationIssue[] => {
  if (!parsed.header) {
    return [ruleIssue("header", "The file is empty.")];
  }
  const issues: ValidationIssue[] = [];
  if (parsed.rows.length === 0) {
    issues.push({
      message:
        "The file has a header but no rows. Add one row for each line item below the header.",
      row: parsed.header.row,
      severity: "error",
    });
  }

  const seen = new Set<string>();
  for (const column of columns) {
    const name = column.name.toLowerCase();
    if (column.role === "ignored") {
      issues.push({
        column: columnLabel(column),
        message: `${columnLabel(column)} will be ignored: it's empty, or it holds text after the amount columns. Delete it if you don't need it, or change its role.`,
        severity: "warning",
      });
    } else if (!column.name) {
      issues.push(
        ruleIssue("header", `${columnLabel(column)} has data but no name.`, {
          column: columnLabel(column),
          row: parsed.header.row,
        })
      );
    } else if (seen.has(name)) {
      issues.push(
        ruleIssue("header", `Two columns are named "${column.name}".`, {
          column: column.name,
          row: parsed.header.row,
          value: column.name,
        })
      );
    }
    seen.add(name);
  }
  return [...issues, ...checkCounts(columns)];
};

const checkCounts = (columns: DetectedColumn[]): ValidationIssue[] => {
  const levels = columns.filter((column) => column.role === "level").length;
  const periods = columns.filter((column) => column.role === "period").length;
  const issues: ValidationIssue[] = [];
  if (levels === 0) {
    issues.push(ruleIssue("levels", "No column holds names (levels)."));
  } else if (levels > MAX_LEVELS) {
    issues.push(
      ruleIssue(
        "levels",
        `The file has ${levels} level columns, and the most is ${MAX_LEVELS}.`
      )
    );
  }
  if (periods < MIN_PERIODS) {
    issues.push(ruleIssue("periods", "No column holds amounts (periods)."));
  }
  return issues;
};

/** A row as the structure checks see it. */
interface RowEntry {
  amounts: (number | "invalid" | null)[];
  /** Type plus level names, lowercased, for duplicate and subtotal matching. */
  key: string[];
  row: number;
  /** False when the row's names are missing or have a gap. */
  usable: boolean;
}

interface Mapping {
  levels: DetectedColumn[];
  periods: DetectedColumn[];
  type?: DetectedColumn;
}

const toMapping = (columns: DetectedColumn[]): Mapping => ({
  levels: columns
    .filter((column) => column.role === "level")
    .sort((a, b) => (a.level ?? 0) - (b.level ?? 0)),
  periods: columns.filter((column) => column.role === "period"),
  type: columns.find((column) => column.reserved === "type"),
});

const cell = (row: CsvRow, column: DetectedColumn) =>
  row.cells[column.index] ?? "";

/** Names: the first level is filled in, and no level is skipped. */
const checkNames = (row: CsvRow, levels: DetectedColumn[]) => {
  const names = levels.map((column) => cell(row, column));
  if (levels.length === 0) return { issues: [], names: [], usable: false };
  if (names[0] === "") {
    return {
      issues: [
        ruleIssue("names", "This row has no name in the first level.", {
          column: columnLabel(levels[0]),
          row: row.row,
        }),
      ],
      names: [],
      usable: false,
    };
  }
  const depth = names.indexOf("");
  const filled = depth === -1 ? names : names.slice(0, depth);
  const skipped = depth !== -1 && names.slice(depth).some((name) => name);
  return {
    issues: skipped
      ? [
          ruleIssue("no-gaps", "This row skips a level.", {
            column: columnLabel(levels[depth]),
            row: row.row,
          }),
        ]
      : [],
    names: filled,
    usable: !skipped,
  };
};

/** Amounts and Type for one row. */
const checkCells = (row: CsvRow, mapping: Mapping) => {
  const issues: ValidationIssue[] = [];
  const amounts = mapping.periods.map((column) => {
    const result = readAmount(cell(row, column));
    if (result.kind === "invalid") {
      issues.push(
        ruleIssue("amounts", "This amount isn't a number.", {
          column: columnLabel(column),
          row: row.row,
          value: cell(row, column),
        })
      );
      return "invalid" as const;
    }
    return result.kind === "amount" ? result.value : null;
  });

  const type = mapping.type ? cell(row, mapping.type) : "";
  if (
    mapping.type &&
    !BUDGET_TYPES.some((budgetType) => budgetType === type.toLowerCase())
  ) {
    issues.push(
      ruleIssue(
        "type",
        type ? `"${type}" isn't a type.` : "This row has no type.",
        { column: columnLabel(mapping.type), row: row.row, value: type }
      )
    );
  }
  return { amounts, issues, type: type.toLowerCase() };
};

const checkRow = (row: CsvRow, mapping: Mapping) => {
  const names = checkNames(row, mapping.levels);
  const cells = checkCells(row, mapping);
  const entry: RowEntry = {
    amounts: cells.amounts,
    key: [cells.type, ...names.names.map((name) => name.toLowerCase())],
    row: row.row,
    usable: names.usable,
  };
  return { entry, issues: [...names.issues, ...cells.issues] };
};

const checkDuplicates = (
  entries: RowEntry[],
  levels: DetectedColumn[]
): ValidationIssue[] => {
  const firstRow = new Map<string, number>();
  const issues: ValidationIssue[] = [];
  for (const entry of entries.filter((candidate) => candidate.usable)) {
    const key = entry.key.join(KEY_SEPARATOR);
    const first = firstRow.get(key);
    if (first === undefined) {
      firstRow.set(key, entry.row);
    } else {
      issues.push(
        ruleIssue(
          "duplicates",
          `This row has the same names as row ${first}.`,
          { column: columnLabel(levels[entry.key.length - 2]), row: entry.row }
        )
      );
    }
  }
  return issues;
};

/** Every shorter path a row sits under, as keys, for example Fund, then Fund > Department. */
const parentKeys = (key: string[]) =>
  key.slice(2).map((_, index) => key.slice(0, index + 2).join(KEY_SEPARATOR));

/** Adds each line item's amounts to every subtotal above it. */
const sumUnderParents = (entries: RowEntry[], periodCount: number) => {
  const parents = new Set(
    entries
      .filter((entry) => entry.usable)
      .flatMap((entry) => parentKeys(entry.key))
  );
  const sums = new Map<string, number[]>();
  // A subtotal can't be checked for a period where a row below it is unreadable.
  const unknown = new Set<string>();
  for (const entry of entries) {
    const key = entry.key.join(KEY_SEPARATOR);
    if (entry.usable && parents.has(key)) continue;
    // A row with a gap belongs somewhere under the names it does have.
    const above = entry.usable
      ? parentKeys(entry.key)
      : [...parentKeys(entry.key), key];
    for (const parent of above) {
      const sum = sums.get(parent) ?? new Array<number>(periodCount).fill(0);
      entry.amounts.forEach((amount, period) => {
        if (amount === "invalid" || !entry.usable) {
          unknown.add(`${parent}${KEY_SEPARATOR}${period}`);
        } else if (amount !== null) sum[period] += amount;
      });
      sums.set(parent, sum);
    }
  }
  return { parents, sums, unknown };
};

/** Warns when a subtotal row doesn't match the line items below it. */
const checkSubtotals = (
  entries: RowEntry[],
  periods: DetectedColumn[]
): ValidationIssue[] => {
  const { parents, sums, unknown } = sumUnderParents(entries, periods.length);
  const issues: ValidationIssue[] = [];
  for (const entry of entries.filter((candidate) => candidate.usable)) {
    const key = entry.key.join(KEY_SEPARATOR);
    if (!parents.has(key)) continue;
    entry.amounts.forEach((amount, period) => {
      const sum = sums.get(key)?.[period] ?? 0;
      if (
        typeof amount !== "number" ||
        unknown.has(`${key}${KEY_SEPARATOR}${period}`) ||
        Math.abs(amount - sum) < SUBTOTAL_TOLERANCE
      ) {
        return;
      }
      issues.push(
        ruleIssue(
          "subtotals",
          `This subtotal is ${AMOUNT_FORMAT.format(amount)}, but the rows below it add up to ${AMOUNT_FORMAT.format(sum)}.`,
          {
            column: columnLabel(periods[period]),
            row: entry.row,
            value: AMOUNT_FORMAT.format(amount),
          }
        )
      );
    });
  }
  return issues;
};

const byRow = (a: ValidationIssue, b: ValidationIssue) =>
  (a.row ?? 0) - (b.row ?? 0);

const summarize = (issues: ValidationIssue[]): ValidationResult => ({
  errorCount: issues.filter((issue) => issue.severity === "error").length,
  issues: issues.slice(0, MAX_ISSUES),
  omitted: Math.max(0, issues.length - MAX_ISSUES),
  warningCount: issues.filter((issue) => issue.severity === "warning").length,
});

/**
 * Checks a parsed file against the format rules in one pass and returns every
 * problem, each pointing to its spreadsheet row and column where it has one.
 * Errors block the import; warnings (a subtotal that doesn't match, an unused
 * column) don't.
 * @param parsed - From `parseCsvText`; its read problems are included
 * @param columns - The column roles, from `detectColumns` or the user's mapping
 * @returns The issues, capped at `MAX_ISSUES`, and the error and warning counts
 */
export const validateCsv = (
  parsed: ParsedCsv,
  columns: DetectedColumn[]
): ValidationResult => {
  const fileIssues = [...parsed.issues, ...checkColumns(parsed, columns)];
  if (!parsed.header) return summarize(fileIssues);

  const mapping = toMapping(columns);
  const checked = parsed.rows.map((row) => checkRow(row, mapping));
  const entries = checked.map((result) => result.entry);
  const rowIssues = [
    ...checked.flatMap((result) => result.issues),
    ...checkDuplicates(entries, mapping.levels),
    ...checkSubtotals(entries, mapping.periods),
  ].sort(byRow);

  return summarize([...fileIssues.sort(byRow), ...rowIssues]);
};
