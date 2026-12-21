# Current Feature

**Phase 2: CSV Format and Data Model.** Define a CSV format that is flexible but unambiguous, the JSON data model every table and chart reads, and user-facing format docs with sample files. Full plan: [`features/02-csv-format-and-data-model.md`](features/02-csv-format-and-data-model.md).

## Status

In progress

## Goals

Decide before writing code:

- [x] Format shape (decided 2026-12-20): a "wide" format, with hierarchy text columns on the left (broadest first, up to 6 levels) and one numeric column per period
- [x] Totals (decided 2026-12-20): users supply leaf rows only and the app computes parent totals. Optional subtotal rows are checked against the computed sum (a warning, not an error)
- [x] Revenue and expenses (decided 2026-12-20): one file with an optional `Type` column (`expense`/`revenue`); the explorer shows each type as its own tree. Without a `Type` column, every row goes into one tree
- [x] Blank amounts (decided 2026-12-21): a blank cell means "no data" for that period, not 0

Sub-features (one branch and PR each):

- [x] **2.1 Types and sample data** (`feature/budget-types`, merged in [bill742/arbo-maps#27](https://github.com/bill742/arbo-maps/pull/27)): `src/types/budget.ts`; 4 fictional sample CSVs (town, national, research grant, Arabic RTL) and a broken sample
- [x] **2.2 Format rules** (`feature/csv-rules`, merged in [bill742/arbo-maps#28](https://github.com/bill742/arbo-maps/pull/28)): `src/lib/csv-format.ts` as the single source of truth; blank amounts mean "no data"
- [ ] **2.3 Format documentation page** (`feature/csv-docs`, in progress): `/docs/csv-format` with an annotated example, a rows-to-tree diagram, common errors and fixes, and sample downloads; a static server component

Acceptance criteria:

- Every sample file is described correctly by the docs page
- The data model covers multiple periods, revenue and expenses, up to 6 levels, and a display direction (`ltr`/`rtl`)
- `pnpm lint`, `pnpm typecheck`, `pnpm build` and `pnpm test` pass; the react-doctor score does not drop
- Axe checks pass on every page

## Notes

- Tests: `csv-docs.spec.ts` (page renders, sample download links return 200, axe passes)
- No unit test runner yet. The parser and validator tests are a phase 3 question; ask before adding one
- Checked against `project-spec.md`: CSV upload, multiple periods (years), expenses and revenue, drill-down levels and format documentation with samples are all in the spec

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
