# Phase 1: Foundation and App Shell

## Status

Done (completed 2026-12-20, [bill742/arbo-maps#21](https://github.com/bill742/arbo-maps/pull/21) to [#26](https://github.com/bill742/arbo-maps/pull/26))

## Goals

- Turn the NextStarter template into the Arbo Maps app shell.
- Set up the shared UI building blocks later phases rely on: layout, navigation, themes, direction-ready components, toasts and loading skeletons.

## Decisions

- ✅ **Starter scaffolding (decided 2026-12-19).** Remove the upsell, GitHub link, carousel (`embla-carousel-react`) and JSON-LD. Keep email capture (`src/lib/email-capture.ts`) for a waiting list.
- ✅ **PostHog analytics and `/privacy` (decided 2026-12-19).** Keep both. Privacy text must later cover uploaded data (phase 6).
- ✅ **Brand direction (decided 2026-12-20).** **Forest**, from the [Dribbble collection](https://dribbble.com/bill1e57/collections/8013908-Visual-budget): deep green brand, lime accent, warm grays; Geist for all text (no serif). Starting values, to be tuned for contrast:
  - Light: page `#F7F8F5`, brand `#1F5F3F`, accent `#8BC34A`
  - Dark: page `#0F1712`, brand `#4CAF7A`, accent `#B5E06B`
  - Chart palette (from the collection's treemap shot): `#7B6EF6`, `#5FD6A4`, `#4A9BE8`, `#F2C94C`, `#E8579A`, `#3BC4C9`, `#F08A6C`, `#B8D94A`
  - The two other options are kept as Pro theme candidates in [phase 8](08-pro-features.md#81-color-themes--featurepro-themes).

## Sub-features

### 1.1 Remove starter scaffolding — `chore/remove-starter` ✅

- [x] Remove the confirmed starter modules, components and env vars.
- [x] Update `.env.example`, `CLAUDE.md` and existing Playwright specs to match.

### 1.2 App shell and navigation — `feature/app-shell` ✅

- [x] Replace the placeholder home page with a simple Arbo Maps landing page: what it does, and a "Try it" link to `/explore`. (Moved from 1.1, since `/explore` is created here.)
- [x] Header with app name, main nav (Explore, CSV format docs) and theme toggle.
- [x] Footer trimmed to app links and privacy.
- [x] Route plan (placeholder pages are fine):
  - `/` landing
  - `/explore` upload and explore (phases 3 to 5)
  - `/docs/csv-format` format documentation (phase 2)
- [x] Responsive: desktop-first, usable on mobile (collapsed nav).

### 1.3 Design tokens and themes — `feature/design-tokens` ✅

- [x] Color, spacing, radius and type tokens in `@theme` in `globals.css`. Light and dark values.
- [x] Theme follows the system by default (existing `next-themes` setup).
- [x] Define a chart palette token set (8 to 12 categorical colors), checked for contrast in both modes. Phase 8 themes build on this.

### 1.4 Direction-ready components — `feature/rtl` ✅

The site stays English and LTR. RTL is a per-dataset display option for the table and chart, built in phases 3 and 4 (decided 2026-12-20). This sub-feature makes the groundwork ready for it.

- [x] Set `dir="ltr"` on `<html>` explicitly.
- [x] Audit existing components for physical properties (`ml-*`, `left-*`) and switch to logical ones, so the same components work inside an RTL container.
- [x] Fix the skip link, which was hidden by pushing it off the left edge.

### 1.5 Feedback primitives — `feature/ui-feedback` ✅

- [x] Add the shadcn/ui toast and mount it in the layout (spec: toasts for actions). shadcn has deprecated its own toast in favor of Sonner, so this uses Sonner.
- [x] Add the shadcn/ui skeleton component.
- [x] Hover states for cards that are links or buttons (`card-interactive` utility), and a global `prefers-reduced-motion` rule.

## Acceptance criteria

- No starter-only UI remains. Every page renders in light and dark.
- `pnpm lint`, `pnpm typecheck`, `pnpm build` and `pnpm test` pass. The react-doctor score does not drop.
- Axe checks pass on every page.

## Tests

- Update `home-page*.spec.ts` for the new landing page.
- New `app-shell.spec.ts`: nav links, theme toggle, mobile nav, LTR document, skip link.

## Notes

- Keep `context/project-overview.md` and `CLAUDE.md` in step with any scaffolding you remove.
