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

- [ ] **3.1 Parse and detect columns** (`feature/csv-parse`, in progress): set up Vitest; `src/lib/csv/parse.ts` (UTF-8, BOM, delimiter detection, header, raw rows with spreadsheet row numbers); `src/lib/csv/detect-columns.ts` (level, period, reserved or ignored)
- [ ] **3.2 Validate** (`feature/csv-validate`): `src/lib/csv/validate.ts` returns every `ValidationIssue` in one pass, capped with a count of the rest
- [ ] **3.3 Build the tree** (`feature/csv-to-tree`): `src/lib/csv/build-tree.ts` produces a `BudgetDataset` with computed totals and stable ids; optional JSON download
- [ ] **3.4 Upload UI** (`feature/upload-ui`): drop zone on `/explore`, column mapping (including display direction), error report, toasts, `sessionStorage`, "Try a sample"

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
