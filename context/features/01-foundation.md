# Phase 1: Foundation and App Shell

## Status

Not started

## Goals

- Turn the NextStarter template into the Arbo Maps app shell.
- Set up the shared UI building blocks later phases rely on: layout, navigation, themes, RTL, toasts and loading skeletons.

## Decisions

- **Starter scaffolding to remove or keep.** Candidates: upsell, GitHub links, email capture (`src/lib/email-capture.ts`), carousel (`src/components/ui/carousel.tsx`, `embla-carousel-react`), JSON-LD. Confirm each one before you delete it (`ai-interaction.md`: never delete files without clarification).
- **Keep PostHog analytics and the `/privacy` page?** Recommended: keep both. Privacy text must later cover uploaded data (phase 6).
- **Brand direction.** Pick a palette and type pairing from the Dribbble collection in the spec. Record it as `@theme` tokens in `src/app/globals.css`.

## Sub-features

### 1.1 Remove starter scaffolding — `chore/remove-starter`

- [ ] Remove the confirmed starter modules, components and env vars.
- [ ] Update `.env.example`, `CLAUDE.md` and existing Playwright specs to match.
- [ ] Replace the placeholder home page with a simple Arbo Maps landing page: what it does, and a "Try it" link to the explorer route.

### 1.2 App shell and navigation — `feature/app-shell`

- [ ] Header with app name, main nav (Explore, CSV format docs) and theme toggle.
- [ ] Footer trimmed to app links and privacy.
- [ ] Route plan (placeholder pages are fine):
  - `/` landing
  - `/explore` upload and explore (phases 3 to 5)
  - `/docs/csv-format` format documentation (phase 2)
- [ ] Responsive: desktop-first, usable on mobile (collapsed nav).

### 1.3 Design tokens and themes — `feature/design-tokens`

- [ ] Color, spacing, radius and type tokens in `@theme` in `globals.css`. Light and dark values.
- [ ] Theme follows the system by default (existing `next-themes` setup).
- [ ] Define a chart palette token set (8 to 12 categorical colors), checked for contrast in both modes. Phase 8 themes build on this.

### 1.4 RTL support — `feature/rtl`

- [ ] Set `dir` on `<html>` (start with a config value or env var; per-dataset or locale switching can come later).
- [ ] Audit existing components for physical properties (`ml-*`, `left-*`) and switch to logical ones.
- [ ] Add a Playwright check that renders key pages with `dir="rtl"`.

### 1.5 Feedback primitives — `feature/ui-feedback`

- [ ] Add the shadcn/ui toast component (spec: toasts for actions) and mount its provider in the layout.
- [ ] Add the shadcn/ui skeleton component.
- [ ] Hover states and transition defaults for cards (respect `prefers-reduced-motion`).

## Acceptance criteria

- No starter-only UI remains. Every page renders in light, dark, LTR and RTL.
- `pnpm lint`, `pnpm typecheck`, `pnpm build` and `pnpm test` pass. The react-doctor score does not drop.
- Axe checks pass on every page.

## Tests

- Update `home-page*.spec.ts` for the new landing page.
- New `app-shell.spec.ts`: nav links, theme toggle, mobile nav, RTL render.

## Notes

- Keep `context/project-overview.md` and `CLAUDE.md` in step with any scaffolding you remove.
