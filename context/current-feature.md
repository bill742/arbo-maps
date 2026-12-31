# Current Feature

**Phase 5: Search and Export.** Find any item in a dataset and jump straight to it, and download the data as CSV. This completes the MVP. Full plan: [`features/05-search-and-export.md`](features/05-search-and-export.md).

## Status

In progress

## Goals

Sub-features (one branch and PR each):

- [ ] **5.1 Search** (`feature/search`, in progress)
- [ ] **5.3 CSV export** (`feature/csv-export`): confirm first what "download a copy of the CSV" covers

5.2, shareable links, moved to phase 6 (decided 2026-12-30).

Acceptance criteria:

- Any node in every sample dataset can be found by name and opened in two interactions or fewer
- Re-uploading an exported CSV gives the same tree
- Axe passes, and everything works by keyboard
- `pnpm lint`, `pnpm typecheck`, `pnpm test:unit`, `pnpm build` and `pnpm test` pass; the react-doctor score does not drop

## Notes

- Until phase 6, a URL only works in the browser tab that holds the dataset. Opened anywhere else, `/explore` shows the upload step
- The axe scans of the review step and the explorer are still skipped in Firefox (see the roadmap's [Known issues](features/00-roadmap.md#known-issues-to-revisit))
- Checked against `project-spec.md`: search and downloading a copy of the CSV are both in the spec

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
- 3.4: upload, review and import a CSV on `/explore`, [bill742/arbo-maps#33](https://github.com/bill742/arbo-maps/pull/33)
- **Phase 3 complete** (2026-12-22): import, conversion and validation, [`features/03-import-and-validation.md`](features/03-import-and-validation.md)
- 4.1: explorer with drill-down table, breadcrumb and view in the URL fragment; file names kept out of requests and analytics, [bill742/arbo-maps#34](https://github.com/bill742/arbo-maps/pull/34)
- 4.2: share, change, sorting and line item details in the budget table, [bill742/arbo-maps#35](https://github.com/bill742/arbo-maps/pull/35)
- 4.3: donut chart linked to the budget table; chart palette reordered for color blindness, [bill742/arbo-maps#36](https://github.com/bill742/arbo-maps/pull/36)
- 4.4: chart, table and breadcrumb follow deep selections; breadcrumb stays in view on phones, [bill742/arbo-maps#37](https://github.com/bill742/arbo-maps/pull/37)
- 4.5: trend chart across periods; js-yaml security update, [bill742/arbo-maps#38](https://github.com/bill742/arbo-maps/pull/38)
- **Phase 4 complete** (2026-12-30): visualization and drill-down, [`features/04-visualization.md`](features/04-visualization.md)
