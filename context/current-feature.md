# Current Feature

**Phase 3: Import, Conversion and Validation.** Users drop a CSV and get a `BudgetDataset`, or a clear list of errors that point to the exact row and cell. Full plan: [`features/03-import-and-validation.md`](features/03-import-and-validation.md).

## Status

In progress

## Goals

Decide before writing code:

- [x] Conversion runs in TypeScript in the browser for the MVP (recommended in the phase plan; Python stays an option for large Pro files)
- [x] CSV parser: Papa Parse (decided 2026-12-21)
- [x] Unit tests: Vitest for pure logic, in `src/**/*.test.ts` (decided 2026-12-21)

Sub-features (one branch and PR each):

- [x] **3.1 Parse and detect columns** (`feature/csv-parse`, [#30](https://github.com/bill742/arbo-maps/pull/30)): Vitest; `src/lib/csv/amount.ts`, `parse.ts` and `detect-columns.ts`
- [x] **3.2 Validate** (`feature/csv-validate`, [#31](https://github.com/bill742/arbo-maps/pull/31)): `src/lib/csv/validate.ts` returns every `ValidationIssue` in one pass, capped at 200 with a count of the rest; `checkFileSize` enforces 5 MB before the file is read
- [x] **3.3 Build the tree** (`feature/csv-to-tree`, [#32](https://github.com/bill742/arbo-maps/pull/32)): `src/lib/csv/build-tree.ts` produces a `BudgetDataset` with computed totals and stable ids
- [ ] **3.4 Upload UI** (`feature/upload-ui`, in progress): drop zone on `/explore`, column mapping (including display direction), error report, toasts, `sessionStorage`, "Try a sample", and the optional JSON download (moved from 3.3, since it needs a button)

Acceptance criteria:

- Every phase 2 sample imports without errors
- `broken-budget.csv` reports each mistake with the correct spreadsheet row and column
- A 5 MB file parses in under 2 seconds without freezing the UI (else move parsing to a Web Worker)
- `pnpm lint`, `pnpm typecheck`, `pnpm test:unit`, `pnpm build` and `pnpm test` pass; the react-doctor score does not drop

## Notes

- Security: treat file content as untrusted (render cells as text only) and check the size limit before reading the whole file
- Checked against `project-spec.md`: CSV upload, conversion to JSON, and validation errors that point to the row and cell are all in the spec

## History

- Project overview and phased roadmap added (`context/project-overview.md`, `context/features/`), [bill742/arbo-maps#20](https://github.com/bill742/arbo-maps/pull/20)
- Fixed the ESLint SARIF step in CI, [bill742/arbo-maps#22](https://github.com/bill742/arbo-maps/pull/22)
- 1.1: removed unused starter scaffolding, [bill742/arbo-maps#21](https://github.com/bill742/arbo-maps/pull/21)
- 1.2: app shell navigation, landing page and placeholder routes, [bill742/arbo-maps#23](https://github.com/bill742/arbo-maps/pull/23)
- 1.3: Forest design tokens and Geist typography, [bill742/arbo-maps#24](https://github.com/bill742/arbo-maps/pull/24)
- 1.4: direction-ready components, RTL scoped to datasets, [bill742/arbo-maps#25](https://github.com/bill742/arbo-maps/pull/25)
- 1.5: toast, skeleton and card feedback primitives, [bill742/arbo-maps#26](https://github.com/bill742/arbo-maps/pull/26)
- **Phase 1 complete** (2026-12-20): foundation and app shell, [`features/01-foundation.md`](features/01-foundation.md)
- 2.1: budget data model types and sample CSVs, [bill742/arbo-maps#27](https://github.com/bill742/arbo-maps/pull/27)
- 2.2: CSV format rules, [bill742/arbo-maps#28](https://github.com/bill742/arbo-maps/pull/28)
- 2.3: CSV format guide, [bill742/arbo-maps#29](https://github.com/bill742/arbo-maps/pull/29)
- **Phase 2 complete** (2026-12-21): CSV format and data model, [`features/02-csv-format-and-data-model.md`](features/02-csv-format-and-data-model.md)
- 3.1: parse CSV files and detect column roles; hoisted the guide's number formatter; React Doctor comments only when there are issues, [bill742/arbo-maps#30](https://github.com/bill742/arbo-maps/pull/30)
- 3.2: validate CSV files with row and cell errors; 5 MB file limit, [bill742/arbo-maps#31](https://github.com/bill742/arbo-maps/pull/31)
- 3.3: build the budget tree from a validated CSV; Tailwind class fixes in the tooltip, [bill742/arbo-maps#32](https://github.com/bill742/arbo-maps/pull/32)
