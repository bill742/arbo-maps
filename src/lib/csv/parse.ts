import Papa from "papaparse";

import { DELIMITERS } from "@/lib/csv-format";
import type { ValidationIssue } from "@/types/budget";

/** A row of the file, with the row number a spreadsheet shows for it. */
export interface CsvRow {
  cells: string[];
  /** 1-based, so it matches the row numbers in Excel, Numbers or Sheets. */
  row: number;
}

export interface ParsedCsv {
  /** The delimiter used, detected from the file. */
  delimiter: string;
  /** The first non-empty row, or null when the file has none. */
  header: CsvRow | null;
  /** Problems found while reading, such as an unclosed quote. */
  issues: ValidationIssue[];
  /** Every non-empty row after the header. */
  rows: CsvRow[];
}

const BOM = "\uFEFF";
const DELIMITER_PREVIEW_ROWS = 50;

const isEmptyRow = (cells: string[]) => cells.every((cell) => cell === "");

/**
 * Turns Papa Parse's quote errors into issues on the right spreadsheet row.
 * Other errors don't apply: the delimiter is passed in, and column counts are
 * checked by validation.
 */
const toIssues = (errors: Papa.ParseError[]): ValidationIssue[] =>
  errors
    .filter((error) => error.type === "Quotes")
    .map((error) => ({
      message:
        "A quote mark isn't closed, so the rest of the row can't be read. Check that each opening quote has a closing one.",
      row: error.row === undefined ? undefined : error.row + 1,
      severity: "error",
    }));

/**
 * Guesses the delimiter from the first rows. Empty lines are skipped here
 * because Papa Parse counts them as one-column rows, which can make it miss a
 * semicolon or tab; the full parse keeps them so row numbers stay right.
 */
const guessDelimiter = (input: string) =>
  Papa.parse<string[]>(input, {
    delimitersToGuess: [...DELIMITERS],
    preview: DELIMITER_PREVIEW_ROWS,
    skipEmptyLines: true,
  }).meta.delimiter;

/**
 * Splits CSV text into rows of trimmed cells, keeping each row's spreadsheet
 * row number. Strips a byte order mark and detects the delimiter (comma,
 * semicolon or tab). Empty rows are dropped. The first non-empty row is the
 * header.
 * @param text - The file's contents, decoded as UTF-8
 * @returns The header, the rows after it, the delimiter and any read problems
 */
export const parseCsvText = (text: string): ParsedCsv => {
  const input = text.startsWith(BOM) ? text.slice(BOM.length) : text;
  const result = Papa.parse<string[]>(input, {
    delimiter: guessDelimiter(input),
    skipEmptyLines: false,
  });

  const rows = result.data
    .map((cells, index) => ({
      cells: cells.map((cell) => cell.trim()),
      row: index + 1,
    }))
    .filter((row) => !isEmptyRow(row.cells));

  return {
    delimiter: result.meta.delimiter,
    header: rows[0] ?? null,
    issues: toIssues(result.errors),
    rows: rows.slice(1),
  };
};

/**
 * Reads an uploaded file as UTF-8 and parses it.
 * @param file - The CSV the user chose or dropped
 * @returns The parsed file
 */
export const parseCsvFile = async (file: File): Promise<ParsedCsv> =>
  parseCsvText(await file.text());
