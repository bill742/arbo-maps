# Current Feature

**Phase 4: Visualization and Drill-Down.** An imported dataset opens as a table and a chart that stay in sync, and clicking either one drills down. Full plan: [`features/04-visualization.md`](features/04-visualization.md).

## Status

In progress

## Goals

Decide before writing code:

- [x] Charting: D3 modules with React rendering the SVG (decided 2026-12-22)
- [x] Chart types in the MVP: donut and trend chart, no sunburst (decided 2026-12-22)
- [x] Negative amounts are left out of the donut, with a note; the table shows them (decided 2026-12-22)

Sub-features (one branch and PR each):

- [x] **4.1 Explorer state** (`feature/explorer-state`): URL state, breadcrumb, period and type controls, direction switch, and a basic table to drill down with
- [x] **4.2 Drill-down table** (`feature/budget-table`): share, change, sorting, and line item details
- [x] **4.3 Donut chart** (`feature/budget-chart`): slices that drill down, highlight with the table, and group small items as "Other"
- [x] **4.4 Deep drill sync** (`feature/drill-sync`): jumps play through each level, links to line items open in their level, and focus and scroll follow
- [ ] **4.5 Trend view** (`feature/trend-chart`, in progress)

Acceptance criteria:

- Table, chart and breadcrumb always show the same node
- Reloading a URL restores the exact view, and the back button steps back through it
- Works with 6 levels and with 200+ children at one level without lag
- Axe passes, and everything works by keyboard
- `pnpm lint`, `pnpm typecheck`, `pnpm test:unit`, `pnpm build` and `pnpm test` pass; the react-doctor score does not drop

## Notes

- Until phase 6, a URL only works in the browser tab that holds the dataset. Opened anywhere else, `/explore` shows the upload step
- The axe scan of the review step is still skipped in Firefox; it was retried in 4.1 (see the roadmap's [Known issues](features/00-roadmap.md#known-issues-to-revisit))
- Checked against `project-spec.md`: tables and pie charts, clicking through data, and LTR and RTL layouts are all in the spec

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
