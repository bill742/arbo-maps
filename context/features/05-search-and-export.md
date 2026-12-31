# Phase 5: Search and Export

## Status

In progress

## Goals

- Find any line item in a dataset and jump straight to it in the table and chart.
- Download a copy of the data as CSV.

This phase completes the **MVP**.

## Decisions

- ✅ **Search engine (decided 2026-12-30).** A simple in-memory index (normalized name, description and code, with accent and case folding). It is built on the first search. No library: with 40,000 rows, the first letter takes about 150 ms and the rest under 20 ms. Add a fuzzy-search library only if simple matching proves too weak.
- **What "download a copy of the CSV" means.** Recommended: offer both the original file as uploaded and a CSV export of the current view (current node and its descendants). Confirm.

## Sub-features

### 5.1 Search — `feature/search`

- [x] Search box in the explorer, above its controls, opened with `/` or `Ctrl/Cmd+K`.
- [x] Searches names, codes and descriptions in every tree. Every word has to appear, in any order, and can also be in the names of the levels above. No typo correction.
- [x] Results show the name, full path (breadcrumb style) and value for the selected period. Matching text highlighted. Names that start with the search come first, then the largest amounts. The first 20 are listed, with a count of the rest.
- [x] Choosing a result sets the explorer path (phase 4 state), so the chart drills down to it. A line item opens in its level, with its details showing.
- [x] Keyboard navigation through the results. Screen reader announcements for the result count.
- [x] Works with RTL text and non-Latin scripts. Accents and case don't matter.

### 5.2 Shareable links

Moved to phase 6 (decided 2026-12-30), see [6.4](06-auth-and-storage.md). It isn't in the spec, and until datasets are saved a link only works in the browser tab that holds the file.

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
