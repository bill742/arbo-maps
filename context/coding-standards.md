# Coding Standards

## TypeScript

- Strict mode enabled (`tsconfig.json`)
- No `any` types - use proper typing or `unknown`
- Define interfaces for all props, API responses, and data models
- Use type inference where obvious, explicit types where helpful
- Use the `@/` path alias for imports from `src/`

## React

- Functional components only (no class components)
- Use hooks for state and side effects
- Keep components focused - one job per component
- Extract reusable logic into custom hooks (see `src/lib/use-scroll-to-section.ts`)

## Next.js

- Next.js 16 App Router. Read the version-matched docs in `node_modules/next/dist/docs/` before writing Next.js code
- Server components by default
- Only use `'use client'` when needed (interactivity, hooks, browser APIs)
- Use Server Actions for form submissions and simple mutations
- Use API routes when you need:
  - Webhooks (Stripe, GitHub, etc.)
  - File uploads with progress tracking
  - Long-running operations
  - Specific HTTP status codes or headers
  - Endpoints for future mobile/CLI clients
  - Third-party integrations
- Otherwise, fetch data directly in server components
- Dynamic routes for item/collection pages

## Tailwind CSS v4

**CRITICAL**: We are using Tailwind CSS v4, which uses CSS-based configuration.

- All theme configuration goes in CSS using the `@theme` directive in `src/app/globals.css`
- Use CSS custom properties for colors, spacing, etc.
- `tailwind.config.ts` is a leftover from the NextStarter template. `globals.css` has no `@config` directive, so Tailwind never loads it. Don't add settings to it or create other JavaScript config files
- Class names are ordered automatically by `prettier-plugin-tailwindcss`

Example v4 configuration:

```css
@import "tailwindcss";

@theme {
  --color-primary: oklch(50% 0.2 250);
}
```

## File Organization

- Components: `src/components/[feature]/component-name.tsx`, with `index.tsx` as the feature's main component (see `src/components/header/`)
- shadcn/ui primitives: `src/components/ui/` (generated; ESLint ignores this folder)
- Pages: `src/app/[route]/page.tsx`
- Server Actions: `src/actions/[feature].ts`
- Types: `src/types/[feature].ts`
- Lib/Utils: `src/lib/[utility].ts`
- Tests: `tests/[feature].spec.ts`

## Naming

- Component files: kebab-case (`mode-toggle.tsx`)
- Components: PascalCase (`ModeToggle`)
- Functions and variables: camelCase
- Module-level literal constants: SCREAMING_SNAKE_CASE (`LAST_UPDATED`, `DEFAULT_POSTHOG_HOST`)
- Types/Interfaces: PascalCase (no prefix)

## Styling

- Tailwind CSS for all styling
- Use shadcn/ui components where applicable
- No inline styles. Exception: `ImageResponse` files such as `opengraph-image.tsx`, which can only use inline styles
- Dark and light modes via `next-themes` (`src/components/theme-provider.tsx`). The default follows the user's system setting
- The site is English and LTR, but a dataset's table and chart can render RTL (per `project-spec.md`, see the spec notes in `project-overview.md`). Use logical properties everywhere so components work inside an RTL container: prefer (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`) over `ml-*`, `mr-*`, `left-*`, `right-*`

## Data and Storage

- Auth, database and storage are **not decided yet** (Supabase is a candidate). Don't add an ORM, database client or auth library until that decision is made
- Validate all external input, especially uploaded CSV data. Validation errors should point to the problem row/cell (per `project-spec.md`)

## Error Handling

- Use try/catch in Server Actions
- Return `{ success, data, error }` pattern from actions
- Show user-friendly error messages. Use toasts for action feedback (per the spec): call `toast()` from `sonner`. The `<Toaster />` (shadcn/ui's Sonner wrapper, `src/components/ui/sonner.tsx`) is mounted in the root layout
- Use `Skeleton` (`src/components/ui/skeleton.tsx`) for loading states, and the `card-interactive` utility for cards that are links or buttons. Motion is turned off globally for `prefers-reduced-motion`

## Testing

- Vitest unit tests for pure logic (CSV parsing, validation, tree building) live next to the code as `src/**/*.test.ts`. Run them with `pnpm test:unit`; they run in Node and need no server
- Playwright end-to-end tests in `tests/`, run against the production build in Chromium, Firefox and WebKit
- Accessibility checks use `@axe-core/playwright` (see the existing specs)
- Run tests: `pnpm test`. Build first (`pnpm build`), or keep `pnpm dev` running, since tests reuse a server already on :3000
- Run one file: `pnpm exec playwright test tests/home-page.spec.ts --project=chromium`

## Code Quality

Enforced by ESLint (`pnpm lint`) and Prettier:

- Object keys sorted alphabetically (`sort-keys-fix`) and imports sorted (`simple-import-sort`)
- Arrow callbacks (`prefer-arrow-callback`) and template literals instead of string concatenation (`prefer-template`)
- No `console` calls (warning). Prefix intentionally unused variables and arguments with `_`
- No commented-out code unless specified
- No unused imports or variables
- Keep functions under 50 lines when possible
- After React changes, run `npx react-doctor@latest --verbose --scope changed --base main --include-untracked` and check that the score didn't drop. `--include-untracked` matters: without it, new files that aren't committed yet are skipped
