# Phase 4: Visualization and Drill-Down

## Status

In progress

## Goals

- Show a dataset as a table and a chart that stay in sync.
- Clicking a row or a slice drills down. The spec: clicking a row 3 levels down makes the chart drill down those 3 levels.

## Decisions

- ✅ **Charting approach (decided 2026-12-22).** D3 modules for layout and math, with React rendering the SVG. This gives full control over drill-down animation, theming and RTL, and avoids D3 fighting React for the DOM. Install only the modules used (`d3-shape` first, in 4.3). Considered: a React chart library (Recharts, visx, ECharts), which is faster to start but harder to customize for drill-down.
- ✅ **Chart types (decided 2026-12-22).** Pie/donut is in the spec. The MVP has a donut for the current level and a trend chart for the selected node across periods (4.5). The sunburst is left out: with 6 levels its outer slices are too thin to read or click, and the breadcrumb and drill-down already cover several levels.
- ✅ **Negative amounts (decided 2026-12-22).** The CSV format allows them, but a donut can't draw them. The donut shows only the positive items, with a note that says how many were left out. The table always shows every item. If nothing is positive, the note replaces the donut.
- **Table.** A plain semantic `<table>` is probably enough. Consider a headless table library only if sorting/virtualization gets complex.

## State model

The single source of truth is the **selected path** (for example, `["General Fund", "Public Works"]`) plus the **selected period** and **tree type** (expense/revenue). It lives in the URL fragment so views are shareable and the back button works:

```
/explore#type=expense&period=FY2026&node=general-fund/public-works
```

- It is a fragment (after the `#`), not a query string, because it holds names from the user's file. Browsers never send the fragment to the server, so the names stay out of request logs. Analytics drops everything after the path on `/explore` URLs (`src/lib/analytics-redaction.ts`).
- Links use the native `history.pushState`, so drilling down never makes a server request.
- Defaults, when a parameter is missing or doesn't match the dataset: the first tree (expenses, then revenue), the latest period with data, and the root. An unknown node falls back to its closest parent that exists.
- Importing a new file or uploading another clears the parameters.
- Until datasets are saved (phase 6), a URL only works in the browser tab that holds the dataset.

The table, chart and breadcrumb all read and write this state. Phase 5 deep links and search reuse it.

## Sub-features

### 4.1 Explorer state — `feature/explorer-state`

- [x] The explorer replaces the "Imported" summary from 3.4. Its title, Download JSON and Upload another file stay.
- [x] A hook (for example, `src/lib/use-explorer-state.ts`) that reads and writes the path, period and type from the URL and resolves the current `BudgetNode`.
- [x] Breadcrumb component: Root > Fund > Department, each crumb clickable.
- [x] Period selector and expense/revenue switch.
- [x] The explorer area (breadcrumb, table, chart) renders inside a container with `dir` from `meta.direction`. The site header, footer and controls outside it stay LTR. A toggle in the explorer switches direction for the current dataset, and the choice is kept with it.
- [x] A basic table of the current node's children (name and amount), so drill-down works from the first PR. 4.2 builds on it.
- [x] A level shows 500 rows at a time, with a "Show more" button, so a flat file with thousands of items doesn't freeze the page.
- [x] After drilling down, keyboard focus moves to the new node's heading.

### 4.2 Drill-down table — `feature/budget-table`

- [x] Rows = children of the current node: name, value for the selected period, share of parent (%), change vs the previous period.
  - Share is "–" for a whole level when any amount in it is negative, with a note, since the percentages would mislead.
  - Change shows the amount and the percentage. The percentage is left out when the earlier amount is 0 or negative. The column is hidden for the oldest period.
  - A file that lists the newest year first is recognized by the years in its period names (`src/lib/periods.ts`).
- [x] Clicking a row with children drills down. A leaf row opens its details in place (code, description, notes, source row number).
- [x] Sortable columns: file order at first, rows with no data always last. The sort is kept from level to level. Keyboard accessible (rows are buttons or links).
- [x] Number formatting via `Intl.NumberFormat`, RTL aware. Amounts are shown in full. Currency symbols wait until a dataset can have a currency (nothing sets `meta.currency` yet), and compact notation is for the charts.

### 4.3 Donut chart — `feature/budget-chart`

- [ ] Donut of the current node's children. The center shows the node's name and total.
- [ ] Hover highlights the slice and the matching table row (and the reverse).
- [ ] Clicking a slice drills down. Clicking the center goes up one level.
- [ ] Animated transitions between levels. Respect `prefers-reduced-motion`.
- [ ] Small slices (< 2%) grouped as "Other", expandable.
- [ ] Accessible: each slice is focusable with a label; a visually hidden summary for screen readers. The table is the accessible alternative.
- [ ] Uses the chart palette tokens from phase 1, with correct colors in dark mode.
- [ ] Check the palette on real data. In light mode, `chart-2` (green) and `chart-6` (teal) are close in color after darkening for 3:1 contrast; keep them apart in slice order, or retune one, and check for color-blind safety.

### 4.4 Deep drill sync — `feature/drill-sync`

- [ ] Selecting a node several levels deep (from a link or, later, search) animates the chart through each level, or jumps straight there with reduced motion.
- [ ] Table scroll position and focus follow the selection.

### 4.5 Trend view — `feature/trend-chart`

- [ ] Bar or line chart of the selected node's values across all periods.

## Layout

- Desktop: chart and table side by side (chart at the start side, so it flips when the dataset is RTL).
- Mobile: chart above the table, breadcrumb sticky.
- Loading skeletons for the chart and table.

## Acceptance criteria

- Table, chart and breadcrumb always show the same node.
- Reloading a URL restores the exact view.
- Works with 6 levels and with 200+ children at one level without lag.
- Axe passes. Fully usable by keyboard.

## Tests

- `explorer.spec.ts`: drill down via the table, via the chart and via the breadcrumb; the back button; URL restore; period switch; RTL render; dark mode render.
