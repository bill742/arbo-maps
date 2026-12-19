# Phase 5: Search, Deep Links and Export

## Status

Not started

## Goals

- Find any line item in a dataset and jump straight to it in the table and chart.
- Download a copy of the data as CSV.

This phase completes the **MVP**.

## Decisions

- **Search engine.** Recommended: a simple in-memory index (normalized name, description and code, with accent and case folding) built when the dataset loads. Add a fuzzy-search library only if simple matching proves too weak.
- **What "download a copy of the CSV" means.** Recommended: offer both the original file as uploaded and a CSV export of the current view (current node and its descendants). Confirm.

## Sub-features

### 5.1 Search — `feature/search`

- [ ] Search box in the explorer header, opened with `/` or `Ctrl/Cmd+K`.
- [ ] Results show the name, full path (breadcrumb style) and value for the selected period. Matching text highlighted.
- [ ] Choosing a result sets the explorer path (phase 4 state), so the chart drills down to it and the row is highlighted.
- [ ] Keyboard navigation through the results. Screen reader announcements for the result count.
- [ ] Works with RTL text and non-Latin scripts.

### 5.2 Shareable links — `feature/deep-links` (not in the spec: confirm before building)

- [ ] "Copy link" button that copies the current URL, with a toast.
- [ ] Note: until phase 6, a link only works in the same browser session because the data is not stored on a server. Show this clearly (for example, "Links work after you save this dataset", from phase 6).

### 5.3 CSV export — `feature/csv-export`

- [ ] Download the original file.
- [ ] Export the current view as CSV (same format as phase 2, so it can be re-uploaded).
- [ ] Guard against CSV formula injection: prefix cells that start with `=`, `+`, `-`, `@` (when not a number) on export.
- [ ] Filenames from the dataset title and node, for example `town-budget-public-works.csv`.

## Acceptance criteria

- Any node in every sample dataset can be found by name and opened in two interactions or fewer.
- Re-uploading an exported CSV gives the same tree.

## Tests

- `search.spec.ts`: search, keyboard selection, chart and table land on the right node.
- `export.spec.ts`: downloads have the right filename and contents; round trip export then import.
