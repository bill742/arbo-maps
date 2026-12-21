import { CURRENCY_SYMBOLS } from "@/lib/csv-format";

/** What an amount cell holds once read. */
export type AmountResult =
  { kind: "amount"; value: number } | { kind: "blank" } | { kind: "invalid" };

// Digits, optionally grouped in threes by thousands separators (commas,
// spaces, or the no-break spaces spreadsheets sometimes export), then an
// optional decimal part after a period. Requiring groups of three means a
// European "1.200,50" is rejected instead of misread as 1.2005.
const AMOUNT = /^(\d+|\d{1,3}([,\s\u00a0\u202f]\d{3})+)?(\.\d+)?$/;
const SEPARATORS = /[,\s\u00a0\u202f]/g;

const stripCurrency = (text: string) =>
  CURRENCY_SYMBOLS.reduce(
    (result, symbol) => result.split(symbol).join(""),
    text
  );

/**
 * Reads an amount cell the ways `AMOUNT_EXAMPLES` in `csv-format.ts` lists:
 * plain or with thousands separators, a currency symbol, decimals after a
 * period, a leading minus or accounting parentheses. A blank cell is "no data",
 * not 0. Anything else, such as words or exponents, is invalid.
 * @param cell - The cell's text as it appears in the file
 * @returns The amount, blank, or invalid
 */
export const readAmount = (cell: string): AmountResult => {
  let text = cell.trim();
  if (text === "") return { kind: "blank" };

  let negative = false;
  if (text.startsWith("(") && text.endsWith(")")) {
    negative = true;
    text = text.slice(1, -1).trim();
  }
  text = stripCurrency(text).trim();
  if (text.startsWith("-")) {
    if (negative) return { kind: "invalid" };
    negative = true;
    text = stripCurrency(text.slice(1)).trim();
  }

  if (text === "" || text === "." || !AMOUNT.test(text)) {
    return { kind: "invalid" };
  }

  const value = Number(text.replace(SEPARATORS, ""));
  return { kind: "amount", value: negative && value !== 0 ? -value : value };
};
