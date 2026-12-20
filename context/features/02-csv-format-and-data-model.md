# Phase 2: CSV Format and Data Model

## Status

Not started

## Goals

- Define a CSV format that is flexible but unambiguous. The spec's main complaint about the original Visual Town Budget was a strict format and failures that were hard to diagnose.
- Define the JSON data model that every table and chart reads.
- Publish user-facing documentation of the format with downloadable samples.

## Decisions

- **Format shape.** Recommended: a "wide" format, described below. Confirm it before phase 3.
- **Leaf-only vs explicit totals.** Recommended: the user supplies leaf rows only and the app computes the totals. Explicit subtotal rows are optional and are checked against the computed sum (a warning, not an error).
- **Revenue and expenses in one file or two?** Recommended: one file with an optional `Type` column (`expense`/`revenue`). The explorer shows each type as its own tree.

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
- Numbers may include currency symbols, thousands separators and parentheses for negatives (`(1,200)` = -1200). Blank means 0 or "no data" (decide in 2.2).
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
  path: string[]; // names from the root to this node
  source?: { row: number }; // CSV row this node came from (leaf rows)
  values: Record<string, number>; // keyed by period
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
  trees: Record<"expense" | "revenue" | "all", BudgetNode>;
}
```

## Sub-features

### 2.1 Types and sample data — `feature/budget-types`

- [ ] Add `src/types/budget.ts` with the model above (final names may change).
- [ ] Add 3 sample CSVs in `public/samples/`: a small town budget, a national-level budget with deeper levels, and a non-government dataset (for example, a research grant). Include one RTL-language sample (Arabic or Hebrew labels).
- [ ] Add one intentionally broken sample for testing errors.

### 2.2 Format rules — `feature/csv-rules`

- [ ] Write the rules above as a single source of truth (a `src/lib/csv-format.ts` constants module: reserved column names, max levels, number formats). Phase 3 validation and the docs page both read it.
- [ ] Decide what blank values mean.

### 2.3 Format documentation page — `feature/csv-docs`

- [ ] `/docs/csv-format`: explains the columns with an annotated example, shows how rows become a tree (a small diagram), lists common errors and how to fix them, and links to the sample downloads.
- [ ] Static server component. No client JS needed.

## Acceptance criteria

- Every sample file is described correctly by the docs page.
- The data model covers multiple periods, revenue and expenses, and up to 6 levels.

## Tests

- `csv-docs.spec.ts`: page renders, sample download links return 200, axe passes.
