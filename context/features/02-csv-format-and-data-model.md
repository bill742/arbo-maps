# Phase 2: CSV Format and Data Model

## Status

Done (completed 2026-12-21, [bill742/arbo-maps#27](https://github.com/bill742/arbo-maps/pull/27) to [#29](https://github.com/bill742/arbo-maps/pull/29))

## Goals

- Define a CSV format that is flexible but unambiguous. The spec's main complaint about the original Visual Town Budget was a strict format and failures that were hard to diagnose.
- Define the JSON data model that every table and chart reads.
- Publish user-facing documentation of the format with downloadable samples.

## Decisions

- ✅ **Format shape (decided 2026-12-20).** A "wide" format, described below.
- ✅ **Leaf-only vs explicit totals (decided 2026-12-20).** The user supplies leaf rows only and the app computes the totals. Explicit subtotal rows are optional and are checked against the computed sum (a warning, not an error).
- ✅ **Revenue and expenses in one file (decided 2026-12-20).** One file with an optional `Type` column (`expense`/`revenue`). The explorer shows each type as its own tree. Without a `Type` column, every row goes into one tree (`trees.all`), which suits non-budget data.

## Proposed CSV format

```csv
Type,Fund,Department,Program,FY2024,FY2025,FY2026
expense,General Fund,Public Works,Road Maintenance,1200000,1250000,1300000
expense,General Fund,Public Works,Snow Removal,400000,380000,410000
expense,General Fund,Education,Elementary,5400000,5600000,5900000
revenue,Taxes,Property Tax,,9000000,9300000,9600000
```

Rules:

- **Header row is required.** The first non-empty row is the header.
- **Hierarchy columns** are the text columns, left to right, from the broadest level to the most detailed. Their names are free (Fund, Department, Program, or Level 1, Level 2...). Up to 6 levels.
- **Value columns** are numeric columns. Each is a period (year, quarter, "Budget" vs "Actual"). At least one is required.
- **Optional reserved columns** (case-insensitive): `Type`, `Description`, `Notes`, `Code`. These are not treated as levels.
- A row may stop early (empty trailing levels). It then sits at that depth. A **gap** (level 3 filled while level 2 is empty) is an error.
- Numbers may include currency symbols, thousands separators and parentheses for negatives (`(1,200)` = -1200). The decimal separator is a period. A **blank** cell means "no data" for that period, not 0 (decided 2026-12-21).
- Each line item appears once: two rows with the same names at every level are an error.
- UTF-8, with or without BOM. Comma delimiter; also detect semicolon and tab.

Column roles are detected automatically. Phase 3 adds a **column mapping step** so users can fix wrong guesses instead of editing their file.

## Data model (TypeScript, `src/types/budget.ts`)

```ts
interface BudgetNode {
  children: BudgetNode[];
  code?: string;
  description?: string;
  id: string; // stable slug of the path, used in URLs
  level: number; // 0 = root
  name: string;
  notes?: string;
  path: string[]; // names from the root to this node
  source?: { row: number }; // CSV row this node came from (leaf rows)
  values: Record<string, number>; // keyed by period; a period with no data is left out
}

interface BudgetDataset {
  meta: {
    createdAt: string;
    currency?: string;
    direction: "ltr" | "rtl"; // how the table and chart lay out; the site stays LTR
    levelNames: string[]; // ["Fund", "Department", "Program"]
    periods: string[]; // ["FY2024", "FY2025", "FY2026"]
    title: string;
  };
  // Only the trees the file has: expense and/or revenue (Type column), or all (no Type column)
  trees: Partial<Record<"expense" | "revenue" | "all", BudgetNode>>;
}
```

## Sub-features

### 2.1 Types and sample data — `feature/budget-types`

- [x] Add `src/types/budget.ts` with the model above, plus `ValidationIssue` (from the project overview).
- [x] Add 4 sample CSVs in `public/samples/`, all fictional:
  - `town-budget.csv`: a small town, 3 levels, revenue and expenses, a `Description` column, 3 fiscal years.
  - `national-budget.csv`: a national budget, 5 levels, a `Code` column, rows that stop at different depths.
  - `research-grant.csv`: a research grant with no `Type` column (one tree), a `Notes` column, and amounts written with `$` and thousands separators.
  - `rtl-town-budget-arabic.csv`: a town budget with Arabic level names and headers, for RTL display.
- [x] Add `broken-budget.csv`, with one mistake per row for phase 3's validator tests:

  | Row | Mistake                                              | Expected issue |
  | --- | ---------------------------------------------------- | -------------- |
  | 3   | `Department` empty while `Program` is filled (a gap) | Error          |
  | 4   | `about 5600000` in `FY2025`                          | Error          |
  | 5   | `Type` is `spending`                                 | Error          |
  | 6   | Same line item as row 2                              | Error          |
  | 7   | No level names                                       | Error          |
  | 8   | `1.596e7.2` in `FY2026`                              | Error          |

  Row 2 is valid. Whether a duplicate is an error or a warning can change in 2.2.

### 2.2 Format rules — `feature/csv-rules`

- [x] Write the rules above as a single source of truth: `src/lib/csv-format.ts` holds the max levels, reserved columns, `Type` values, delimiters, currency symbols, accepted amount formats (with examples) and the rules in plain language with their severity. Phase 3 validation and the docs page both read it.
- [x] Blank values mean "no data" (decided 2026-12-21). A period with no data is left out of a node's `values`. A parent's value is the sum of its children that have data, and the parent has no value for a period when none of them do, so a trend chart shows a gap instead of a false drop to 0.
- [x] Comma decimals (`1.200,50`) are not supported in the MVP: they can't be told apart from thousands separators reliably. Revisit if users ask.

### 2.3 Format documentation page — `feature/csv-docs`

- [x] `/docs/csv-format`: an annotated example table, how rows become a tree (totals computed from the example), optional columns, accepted amount formats, every rule with its severity and fix, sample downloads and file details. Now indexable.
- [x] Static server component. No client JS needed. Everything rule-related comes from `src/lib/csv-format.ts`, which also gained a `fix` for each rule so phase 3's error messages can suggest the same fixes.

## Acceptance criteria

- Every sample file is described correctly by the docs page.
- The data model covers multiple periods, revenue and expenses, and up to 6 levels.

## Tests

- `csv-docs.spec.ts`: page renders, sample download links return 200, axe passes.
