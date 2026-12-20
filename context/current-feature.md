# Current Feature

**Phase 1: Foundation and App Shell.** Turn the NextStarter template into the Arbo Maps app shell, with the shared UI building blocks later phases rely on. Full plan: [`features/01-foundation.md`](features/01-foundation.md).

## Status

In progress

## Goals

Decide before writing code:

- [x] Starter scaffolding: remove the upsell, GitHub link, carousel and JSON-LD; keep email capture for a waiting list (decided 2026-12-19)
- [x] Keep PostHog analytics and the `/privacy` page (decided 2026-12-19)
- [ ] Brand direction: palette and type pairing from the Dribbble collection, recorded as `@theme` tokens

Sub-features (one branch and PR each):

- [x] **1.1 Remove starter scaffolding** (`chore/remove-starter`, merged in [bill742/arbo-maps#21](https://github.com/bill742/arbo-maps/pull/21)): removed the upsell, GitHub link, carousel and JSON-LD and their env vars; kept email capture for a waiting list
- [ ] **1.2 App shell and navigation** (`feature/app-shell`, in progress): landing page linking to `/explore` (moved from 1.1); header with nav (Explore, CSV format docs) and theme toggle; trimmed footer; placeholder routes `/`, `/explore`, `/docs/csv-format`; collapsed nav on mobile
- [ ] **1.3 Design tokens and themes** (`feature/design-tokens`): color, spacing, radius and type tokens in `globals.css` for light and dark; system theme by default; 8 to 12 color chart palette checked for contrast
- [ ] **1.4 RTL support** (`feature/rtl`): `dir` on `<html>`; switch physical properties to logical ones; Playwright RTL check
- [ ] **1.5 Feedback primitives** (`feature/ui-feedback`): shadcn/ui toast and skeleton; card hover states and transitions that respect `prefers-reduced-motion`

Acceptance criteria:

- No starter-only UI remains. Every page renders in light, dark, LTR and RTL
- `pnpm lint`, `pnpm typecheck`, `pnpm build` and `pnpm test` pass; the react-doctor score does not drop
- Axe checks pass on every page

## Notes

- Tests: update `home-page*.spec.ts` for the new landing page; add `app-shell.spec.ts` (nav links, theme toggle, mobile nav, RTL render)
- Keep `context/project-overview.md` and `CLAUDE.md` in step with any scaffolding removed
- The waiting list is not in `project-spec.md`. Email capture is kept as configuration only; building the form needs adding to the spec first
- Checked against `project-spec.md`: dark/light modes, LTR/RTL, toasts, loading skeletons, hover states and smooth transitions are all in the spec's UI/UX section

## History

- Project overview and phased roadmap added (`context/project-overview.md`, `context/features/`), [bill742/arbo-maps#20](https://github.com/bill742/arbo-maps/pull/20)
- Fixed the ESLint SARIF step in CI, [bill742/arbo-maps#22](https://github.com/bill742/arbo-maps/pull/22)
- 1.1: removed unused starter scaffolding, [bill742/arbo-maps#21](https://github.com/bill742/arbo-maps/pull/21)
