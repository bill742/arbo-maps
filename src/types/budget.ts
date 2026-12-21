/**
 * The data model every Arbo Maps table and chart reads.
 *
 * A CSV (see context/features/02-csv-format-and-data-model.md) becomes one
 * `BudgetDataset`: a tree per budget type, where users supply only the leaf
 * rows and every parent's values are the sum of its children.
 */

/** Which tree a row belongs to, from the CSV's optional `Type` column. */
export type BudgetType = "expense" | "revenue";

/**
 * Key of a tree in `BudgetDataset.trees`. With a `Type` column, rows go into
 * `expense` and `revenue`. Without one, every row goes into `all`, which suits
 * non-budget data such as a research grant.
 */
export type BudgetTreeKey = BudgetType | "all";

/** How the table and chart lay out. The site itself is always LTR. */
export type DisplayDirection = "ltr" | "rtl";

export interface BudgetNode {
  children: BudgetNode[];
  /** From the optional `Code` column (an account or line-item code). */
  code?: string;
  /** From the optional `Description` column. */
  description?: string;
  /** Stable slug of the path, used in URLs (for example "general-fund/public-works"). */
  id: string;
  /** 0 is the root; 1 is the first hierarchy column, up to 6. */
  level: number;
  name: string;
  /** From the optional `Notes` column. */
  notes?: string;
  /** Names from the root to this node, excluding the root. */
  path: string[];
  /** The 1-based CSV row a leaf came from, so errors and details can point to it. */
  source?: { row: number };
  /**
   * Amount per period, keyed by the period's column name. A period with no
   * data (a blank cell) is left out, not stored as 0. A parent holds the sum of
   * its children that have data, and has no value when none of them do.
   */
  values: Record<string, number>;
}

export interface BudgetDatasetMeta {
  createdAt: string;
  /** ISO 4217 code, such as "USD", when it is known. */
  currency?: string;
  direction: DisplayDirection;
  /** Hierarchy column names, broadest first (for example ["Fund", "Department", "Program"]). */
  levelNames: string[];
  /** Value column names, in file order (for example ["FY2024", "FY2025", "FY2026"]). */
  periods: string[];
  title: string;
}

export interface BudgetDataset {
  meta: BudgetDatasetMeta;
  /** Only the trees the file has: `expense` and/or `revenue`, or `all`. */
  trees: Partial<Record<BudgetTreeKey, BudgetNode>>;
}

/** A problem found while importing a CSV, pointing to the row and cell where it can. */
export interface ValidationIssue {
  /** Header name of the column with the problem. */
  column?: string;
  /** Plain language, with a suggested fix. */
  message: string;
  /** 1-based, matching the row numbers a spreadsheet shows. */
  row?: number;
  severity: "error" | "warning";
  /** The cell's text as it appears in the file. */
  value?: string;
}
