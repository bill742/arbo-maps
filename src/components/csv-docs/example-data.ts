/** The small example used throughout the CSV format guide. */

export type ColumnRole = "level" | "period" | "reserved";

export const EXAMPLE_COLUMNS: readonly {
  label: string;
  name: string;
  role: ColumnRole;
}[] = [
  { label: "Type (optional)", name: "Type", role: "reserved" },
  { label: "Level 1", name: "Fund", role: "level" },
  { label: "Level 2", name: "Department", role: "level" },
  { label: "Level 3", name: "Program", role: "level" },
  { label: "Period", name: "FY2024", role: "period" },
  { label: "Period", name: "FY2025", role: "period" },
  { label: "Period", name: "FY2026", role: "period" },
];

export const EXAMPLE_ROWS: readonly (readonly string[])[] = [
  [
    "expense",
    "General Fund",
    "Public Works",
    "Road Maintenance",
    "1200000",
    "1250000",
    "1300000",
  ],
  [
    "expense",
    "General Fund",
    "Public Works",
    "Snow Removal",
    "400000",
    "380000",
    "410000",
  ],
  [
    "expense",
    "General Fund",
    "Education",
    "Elementary",
    "5400000",
    "5600000",
    "5900000",
  ],
  ["revenue", "Taxes", "Property Tax", "", "9000000", "9300000", "9600000"],
];

/** The period the tree diagram totals. */
export const EXAMPLE_PERIOD = "FY2026";

// Created once: building an Intl formatter is slow, and the guide formats
// every amount in its tree and tables.
const AMOUNT_FORMAT = new Intl.NumberFormat("en-US");

/** Formats whole amounts the same way on the server and in every browser. */
export const formatAmount = (value: number) => AMOUNT_FORMAT.format(value);
