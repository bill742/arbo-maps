# Arbo Maps Roadmap

This folder breaks `project-spec.md` into phases. Each phase has its own document with goals, scope, sub-features, decisions, acceptance criteria and tests.

## How to use these documents

- Each phase lists **sub-features**. A sub-feature is one unit of the standard workflow in `context/ai-interaction.md`: one branch, one PR.
- To start work, copy a sub-feature into `context/current-feature.md`, check it against `project-spec.md`, then branch (`feature/[name]`).
- When a sub-feature merges, tick it here and add it to the History in `current-feature.md`.
- Each phase starts with a **Decisions** section. Settle those before you write code for that phase.

## Guiding approach

Build a working product **without a backend first**. Phases 1 to 5 run entirely in the browser: upload a CSV, validate it, and explore it. Auth, storage and payments come after the core experience is proven. This also keeps the undecided auth/storage choice (see `coding-standards.md`) off the critical path.

## Phases

| #   | Phase                                                            | Depends on | Backend needed               |
| --- | ---------------------------------------------------------------- | ---------- | ---------------------------- |
| 1   | [Foundation and app shell](01-foundation.md)                     | none       | No                           |
| 2   | [CSV format and data model](02-csv-format-and-data-model.md)     | 1          | No                           |
| 3   | [Import, conversion and validation](03-import-and-validation.md) | 2          | No (Yes if Python is chosen) |
| 4   | [Visualization and drill-down](04-visualization.md)              | 3          | No                           |
| 5   | [Search, deep links and export](05-search-and-export.md)         | 4          | No                           |
| 6   | [Accounts, auth and storage](06-auth-and-storage.md)             | 5          | Yes                          |
| 7   | [Freemium tiers and billing](07-monetization.md)                 | 6          | Yes                          |
| 8   | [Pro features: themes and AI summaries](08-pro-features.md)      | 7          | Yes                          |
| 9   | [Polish, accessibility and launch](09-launch.md)                 | 1 to 8     | Yes                          |

Phases 1 to 5 form the **MVP**: a useful public tool without accounts. Phase 9 tasks (accessibility, RTL and performance checks) also run as part of every phase. Phase 9 is the final audit and launch.

## Open decisions across the project

| Decision                                                   | Needed by | Notes                                                             |
| ---------------------------------------------------------- | --------- | ----------------------------------------------------------------- |
| ~~Charting library (D3 modules vs a React chart library)~~ | Phase 4   | ✅ Decided 2026-12-22: D3 modules, with React rendering the SVG.  |
| ~~CSV conversion in Python vs TypeScript~~                 | Phase 3   | ✅ Decided 2026-12-21: TypeScript in the browser with Papa Parse. |
| Auth and storage provider (Supabase or other)              | Phase 6   | Don't add any auth/DB library before this.                        |
| Payments provider                                          | Phase 7   | Stripe is the usual default.                                      |
| Exact free and Pro limits                                  | Phase 7   | Spec: 3 to 5 free uploads, a file size cap.                       |
| AI provider and cost controls                              | Phase 8   | Pro only.                                                         |
| ~~Unit test runner for parser/validator logic~~            | Phase 3   | ✅ Decided 2026-12-21: Vitest.                                    |

## Known issues to revisit

- [ ] **Firefox crashes during the axe scan of the upload review step** (found 2026-12-22 in 3.4). Playwright's Firefox segfaults (signal 11) when axe scans that step, in most runs against the production build. The scan is skipped in Firefox only, in `tests/explore.spec.ts`; Chromium and WebKit still run it, and Firefox runs every other test.
  - Known so far: it happens only with axe, and only on this step. Removing any single part of the page or any one axe rule doesn't stop it. Seen with Playwright 1.65.2 and `@axe-core/playwright` 4.14.1.
  - Retried in 4.1 (2026-12-22): the review step still crashed in 3 of 6 runs. The explorer, which also has a table, passed 6 of 6, so tables alone are not the cause.
  - 4.2 (2026-12-23): the explorer now crashes too, so its axe scan is also skipped in Firefox. The crash isn't only axe: `allInnerTexts()` and `allTextContents()` on the table crashed the test runner's Firefox 159 every time, while reading the same cells from page code (`page.evaluate`) worked. That points to Playwright's Firefox rather than the app. `expect(locator).toHaveText([...])` is a safe replacement.
  - When to retry: after a Playwright or axe update, when the explorer adds more tables (phase 4), and at the latest in the phase 9 accessibility audit. Remove the skip and run the test several times in Firefox against the production build. If another page starts crashing, make a minimal reproduction and report it to Playwright.

## Out of scope (for now)

Anything not in `project-spec.md`. The spec's "Other potential ways to monetize?" is an open question and is listed in phase 7 as ideas only, not tasks.
