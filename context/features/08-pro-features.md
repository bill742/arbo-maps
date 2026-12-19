# Phase 8: Pro Features — Themes and AI Summaries

## Status

Not started

## Goals

- Pro users can choose from several color themes for charts and the UI.
- Pro users can generate an AI summary of a dataset or a node.

## Decisions

- **Theme scope.** Recommended: themes change the chart palette and accent colors only. Light/dark stays separate and free. Each theme has light and dark values.
- **Theme per user or per dataset?** Recommended: per dataset (a shared budget looks the way its owner chose), with a user default.
- **AI provider and model.** Check current models, pricing and docs before choosing.
- **Cost controls.** A monthly summary quota per Pro user. Cache summaries per dataset version and node so repeat views cost nothing.
- **Data sent to the AI.** Send aggregated numbers (node names, totals, period changes), not the raw file. Say so in the privacy page.

## Sub-features

### 8.1 Color themes — `feature/pro-themes`

- [ ] 4 to 6 themes as CSS custom property sets in `globals.css` (`[data-theme="..."]`), built on the phase 1 tokens.
- [ ] Each palette checked for contrast and color-blind safety in light and dark modes.
- [ ] Theme picker on the dataset settings; free users see a locked preview with an upgrade link.

### 8.2 AI summaries — `feature/ai-summaries`

- [ ] "Summarize" button on the explorer for the current node: a plain-language overview, the biggest items, notable changes between periods.
- [ ] Runs on the server; checks the plan and quota first.
- [ ] Streams the response; shows a skeleton while waiting.
- [ ] Summaries stored with the dataset and invalidated when the file is replaced.
- [ ] Clear label that the text is AI-generated and may contain mistakes; numbers cited in the summary come from the computed tree.

## Acceptance criteria

- Free users can't call the summary action or apply Pro themes (checked on the server).
- A summary for a cached node loads without a new AI call.

## Tests

- `themes.spec.ts`: switching themes changes chart colors in both modes; locked for free users.
- `ai-summary.spec.ts`: mock the AI call in tests; check gating, caching and the quota message.
