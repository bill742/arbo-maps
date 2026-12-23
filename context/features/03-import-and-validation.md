# Phase 3: Import, Conversion and Validation

## Status

Done (completed 2026-12-22, [bill742/arbo-maps#30](https://github.com/bill742/arbo-maps/pull/30) to [#33](https://github.com/bill742/arbo-maps/pull/33))

## Goals

- Users can drop a CSV and get a `BudgetDataset` (phase 2) or a clear list of errors that point to the exact row and cell.
- Fix the original project's biggest pain point: failed uploads that are hard to diagnose.

## Decisions

### Conversion: Python vs TypeScript

The spec suggests a Python script. Options:

| Option                                                 | Pros                                                                                          | Cons                                                                                                                                 |
| ------------------------------------------------------ | --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| **A. TypeScript in the browser** (recommended for MVP) | Instant feedback, no server, file never leaves the device (privacy), works before auth exists | Very large files are limited by browser memory                                                                                       |
| B. Python serverless function                          | Matches the spec; reuse pandas for heavy files                                                | Needs a backend early; Vercel function request bodies max out at 4.5 MB, so large files need a storage upload first; slower feedback |
| C. Both                                                | Browser for preview, Python for stored/Pro imports                                            | Two implementations of the same rules to keep in sync                                                                                |

Recommended: **A** now. Revisit B in phase 6/7 if Pro file sizes outgrow the browser. Keep the logic in pure functions so it can be moved.

### CSV parser

✅ **Papa Parse (decided 2026-12-21).** Built for the browser: reads a `File` directly, detects the delimiter (limited to comma, semicolon and tab, from `csv-format.ts`), streams, and can parse in a Web Worker for large files. It only splits the file into raw rows; our code in `src/lib/csv/` detects column roles and validates against `csv-format.ts`, so the library stays swappable. Considered: csv-parse (Node-first, its browser build is large) and d3-dsv (no delimiter detection or worker).

### Unit tests

✅ **Vitest (decided 2026-12-21).** Pure logic (parse, detect, validate, build-tree) gets unit tests in `src/**/*.test.ts`, next to the code, run with `pnpm test:unit` and in CI. Playwright keeps `tests/*.spec.ts` for end-to-end tests. Considered: Node's built-in runner (can't resolve `@/` without a loader), Jest (more setup for TypeScript and ESM) and Playwright alone (starts the server and repeats pure tests in 3 browsers).

## Sub-features

### 3.1 Parse and detect columns — `feature/csv-parse`

- [x] Set up Vitest (`vitest.config.mts`, `pnpm test:unit`, a CI job).
- [x] `src/lib/csv/amount.ts`: reads an amount cell in every format `AMOUNT_EXAMPLES` lists. Thousands separators must group digits in threes, so a European `1.200,50` is rejected instead of misread as 1.2005.
- [x] `src/lib/csv/parse.ts`: UTF-8, BOM, delimiter detection (comma, semicolon or tab, guessed from a preview with empty lines skipped), header, trimmed rows with their spreadsheet row numbers (a quoted line break stays one row), and unclosed quotes reported by row.
- [x] `src/lib/csv/detect-columns.ts`: reserved columns by name (any case); columns where most filled cells are amounts are periods, so one bad cell is reported rather than changing the column's role; text columns before the first period are levels; empty columns and text after the periods are ignored.

### 3.2 Validate — `feature/csv-validate`

- [x] `src/lib/csv/validate.ts`: `validateCsv(parsed, columns)` takes the parsed file and the column roles (detected, or as the user maps them in 3.4) and returns `{ issues, omitted, errorCount, warningCount }`. Each issue is a `ValidationIssue` (`src/types/budget.ts`) whose message states the problem, then the fix from `FORMAT_RULES`.
- [x] Errors: empty file, header with no rows, unnamed or repeated column names, no level column, more than `MAX_LEVELS` levels, no period column, amounts that aren't numbers, a skipped level, a row with no first-level name, duplicate line items (same type and names, any case), unknown or blank `Type`, and unclosed quotes (from parsing).
- [x] Warnings, which don't block the import: a subtotal row that doesn't match the line items below it (checked to the cent, and skipped for a period where a row below can't be read), and ignored columns.
- [x] File too large: `checkFileSize(file.size)` runs before the file is read. `MAX_FILE_BYTES` (5 MB, in `src/lib/csv-format.ts`) matches the performance target. Decided 2026-12-21: keep 5 MB for now, and revisit free and Pro limits once the app runs on a production server (phase 7).
- [x] All issues are collected in one pass, file-wide ones first, then by row. The list is capped at `MAX_ISSUES` (200), and `omitted` counts the rest.
- [x] Every sample imports with no issues, and `broken-budget.csv` reports its 6 mistakes on the right rows and columns. A generated 5 MB file (77,000 rows) parses and validates in about 0.5 s in Node; the browser timing is checked in 3.4.

### 3.3 Build the tree — `feature/csv-to-tree`

- [x] `src/lib/csv/build-tree.ts`: `buildDataset(parsed, columns, { title, direction, currency })` produces a `BudgetDataset`:
  - One tree per type (`expense`, `revenue`), or one `all` tree without a Type column. The roots are named Expenses, Revenue and Total, with id `""`.
  - A parent's values are the sum of its children that have data. A period with no data is left out, not stored as 0. A subtotal row's own amounts aren't used (validation warns if they don't match), but its Code, Description and Notes are.
  - Ids are slugs of the path joined by `/`, such as `general-fund/public-works`. Slugs keep letters in any script, so Arabic names stay readable; two names with the same slug under one parent get `-2`, `-3`. The same file always gives the same ids.
  - Names match without regard to case, keeping the first spelling. Children keep file order. Each line item keeps its source row.
  - Rows the validator reports as errors (no name, a skipped level, an unknown Type) are left out.
  - `meta.currency` is set only when the user gives a code: a "$" alone can't tell USD from CAD.
- [x] A generated 5 MB file (77,000 rows) parses, validates and builds in about 0.9 s in Node.
- [ ] ~~Optional download of the generated JSON~~: moved to 3.4, since it needs a button.

### 3.4 Upload UI — `feature/upload-ui`

- [x] Optional download of the generated JSON (moved from 3.3; useful for debugging and for the spec's "converted to json" step).
- [x] On `/explore`: drag-and-drop zone plus a file picker, with a skeleton while parsing.
- [x] Column mapping step: shows the detected roles with a preview of the first rows. Users can change roles and the order of levels, and choose the display direction (left to right by default, or right to left for RTL-language data). The choice is stored in `meta.direction`.
- [x] Error report: a table of issues (row, column, value, message), sorted by row. Highlight the bad cells in the preview. Offer a link to the CSV docs.
- [x] Toasts for success and failure.
- [x] Keep the current dataset in memory and in `sessionStorage` so a refresh doesn't lose it. (Persistent storage is phase 6.)
- [x] "Try a sample" buttons that load the phase 2 samples.
- [x] A close button (X) on the review step goes back to the upload step, next to "Choose another file".
- [x] When there are no errors, the review step confirms that the file is ready to import.
- [x] Browser timing for a 5 MB file (63,000 rows, dev build): about 0.55 s to read and check, 0.3 s to check again after a role change and 0.3 s to import. The longest freeze is 0.4 s, so no Web Worker is needed.

## Acceptance criteria

- Every phase 2 sample imports without errors.
- The broken sample reports each problem with the correct spreadsheet row number and column.
- A 5 MB file parses in under 2 seconds on a mid-range laptop without freezing the UI. If it doesn't, move parsing to a Web Worker.

## Tests

- Playwright `explore.spec.ts`: upload each sample, map columns, see the explorer; upload the broken sample, see the issue rows.
- Unit tests for parse, detect, validate and build-tree (if a runner is approved).

## Security

- Treat file content as untrusted: render cell values as text only, never as HTML.
- Enforce the size limit before reading the whole file.
