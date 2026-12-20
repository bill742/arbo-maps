# Phase 4: Visualization and Drill-Down

## Status

Not started

## Goals

- Show a dataset as a table and a chart that stay in sync.
- Clicking a row or a slice drills down. The spec: clicking a row 3 levels down makes the chart drill down those 3 levels.

## Decisions

- **Charting approach.** The spec suggests D3 or similar.
  - Recommended: D3 modules for layout and math (hierarchy, pie/arc, scales, transitions) with React rendering the SVG. This gives full control over drill-down animation, theming and RTL, and avoids D3 fighting React for the DOM.
  - Alternative: a React chart library (Recharts, visx, ECharts). Faster to start, harder to customize drill-down transitions.
  - Check current docs with Context7 before you choose.
- **Chart types.** Pie/donut is in the spec. Recommended: a donut for the current level, with an optional sunburst view (shows several levels at once), and a period-over-period bar or line chart for the selected node. Confirm which ones are in the MVP.
- **Table.** A plain semantic `<table>` is probably enough. Consider a headless table library only if sorting/virtualization gets complex.

## State model

The single source of truth is the **selected path** (for example, `["General Fund", "Public Works"]`) plus the **selected period** and **tree type** (expense/revenue). It lives in the URL search params so views are shareable and the back button works:

```
/explore?type=expense&period=FY2026&node=general-fund/public-works
```

The table, chart and breadcrumb all read and write this state. Phase 5 deep links and search reuse it.

## Sub-features

### 4.1 Explorer state — `feature/explorer-state`

- [ ] A hook (for example, `src/lib/use-explorer-state.ts`) that reads and writes the path, period and type from the URL and resolves the current `BudgetNode`.
- [ ] Breadcrumb component: Root > Fund > Department, each crumb clickable.
- [ ] Period selector and expense/revenue switch.
- [ ] The explorer area (breadcrumb, table, chart) renders inside a container with `dir` from `meta.direction`. The site header, footer and controls outside it stay LTR. A toggle in the explorer switches direction for the current dataset.

### 4.2 Drill-down table — `feature/budget-table`

- [ ] Rows = children of the current node: name, value for the selected period, share of parent (%), change vs the previous period.
- [ ] Clicking a row with children drills down. A leaf row shows its details (description, notes, source row number).
- [ ] Sortable columns. Keyboard accessible (rows are buttons or links).
- [ ] Number formatting via `Intl.NumberFormat` (currency, compact notation), RTL aware.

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

### 4.5 Trend view — `feature/trend-chart` (confirm it's in the MVP)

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
