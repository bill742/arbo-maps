# Phase 3: Import, Conversion and Validation

## Status

Not started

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

Use a maintained parser library rather than hand-rolling one (quoted fields, embedded newlines, BOM). Check current docs with Context7 before you choose.

### Unit tests

Parsing and validation are pure logic that is much easier to test with unit tests than with Playwright. `coding-standards.md` says to ask before adding a unit test runner. Ask at the start of this phase.

## Sub-features

### 3.1 Parse and detect columns — `feature/csv-parse`

- [ ] `src/lib/csv/parse.ts`: read the file (UTF-8, BOM, delimiter detection), find the header, return raw rows with their original row numbers.
- [ ] `src/lib/csv/detect-columns.ts`: guess each column's role (hierarchy level, value/period, reserved, ignored).

### 3.2 Validate — `feature/csv-validate`

- [ ] `src/lib/csv/validate.ts` returns `ValidationIssue[]`:

```ts
interface ValidationIssue {
  column?: string; // header name
  message: string; // plain language, with a fix suggestion
  row?: number; // 1-based, matches spreadsheet row numbers
  severity: "error" | "warning";
  value?: string;
}
```

- [ ] Errors: missing header, no hierarchy column, no value column, non-numeric value, hierarchy gap, too many levels, file empty, file too large.
- [ ] Warnings: duplicate paths (values get summed), subtotal row doesn't match the computed sum, unknown `Type` value, trailing empty columns.
- [ ] Collect all issues in one pass (don't stop at the first). Cap the list (for example, 200) and show a count of the rest.

### 3.3 Build the tree — `feature/csv-to-tree`

- [ ] `src/lib/csv/build-tree.ts`: rows plus column mapping produce a `BudgetDataset` with computed totals and stable ids.
- [ ] Optional download of the generated JSON (useful for debugging and for the spec's "converted to json" step).

### 3.4 Upload UI — `feature/upload-ui`

- [ ] On `/explore`: drag-and-drop zone plus a file picker, with a skeleton while parsing.
- [ ] Column mapping step: shows the detected roles with a preview of the first rows. Users can change roles and the order of levels, and choose the display direction (left to right by default, or right to left for RTL-language data). The choice is stored in `meta.direction`.
- [ ] Error report: a table of issues (row, column, value, message), sorted by row. Highlight the bad cells in the preview. Offer a link to the CSV docs.
- [ ] Toasts for success and failure.
- [ ] Keep the current dataset in memory and in `sessionStorage` so a refresh doesn't lose it. (Persistent storage is phase 6.)
- [ ] "Try a sample" buttons that load the phase 2 samples.

## Acceptance criteria

- Every phase 2 sample imports without errors.
- The broken sample reports each problem with the correct spreadsheet row number and column.
- A 5 MB file parses in under 2 seconds on a mid-range laptop without freezing the UI. If it doesn't, move parsing to a Web Worker.

## Tests

- Playwright `upload.spec.ts`: upload each sample, map columns, see the explorer; upload the broken sample, see the issue rows.
- Unit tests for parse, detect, validate and build-tree (if a runner is approved).

## Security

- Treat file content as untrusted: render cell values as text only, never as HTML.
- Enforce the size limit before reading the whole file.
