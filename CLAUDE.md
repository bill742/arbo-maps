# CLAUDE.md

An app to convert budget data from a csv file into a dynamic graphical interface.

## Context

Read the following to get the full context of the project:

- @context/project-overview.md
- @context/coding-standards.md
- @context/ai-interaction.md
- @context/current-feature.md

## Project status

Arbo Maps lets users upload a CSV of budget data (expenses/revenue) and explore it as drill-down tables and charts. It's a modern rebuild of the [Visual Town Budget](https://github.com/goinvo/Visual-Town-Budget) idea. The product requirements live in `project-spec.md`. Read it before you build features.

The repo is currently the **NextStarter** template (a marketing/landing-page starter) with **no budget features built yet**. Much of `src/` is starter scaffolding: header and footer, the privacy page and opt-in analytics and email-capture flags. The upsell, GitHub link, carousel and JSON-LD were removed in phase 1. Expect to replace or remove it as the app takes shape.

Planned direction from the spec: a password-protected upload page, CSV→JSON conversion (the spec suggests a Python script), D3-style charts and tables with click-through drill-down that stays in sync between table and chart, search, CSV download, validation errors that point to the bad row or cell, dark and light themes, an RTL display option for dataset tables and charts (the site itself stays English and LTR), and a freemium model with free and Pro tiers. Auth and storage aren't decided yet (Supabase is a candidate).

## Commands

Node 24 (`.node-version`, `engines`). The lockfile is `pnpm-lock.yaml`, so install with `pnpm install`.

```bash
pnpm dev                 # next dev --turbopack on :3000
pnpm build && pnpm start # production build/serve
pnpm lint                # eslint (flat config)
pnpm typecheck           # next typegen && tsc --noEmit (typegen is required; .next/types is gitignored)
pnpm test                # Playwright, chromium/firefox/webkit
pnpm test:unit           # Vitest unit tests for pure logic (src/**/*.test.ts)
npx playwright test tests/home-page.spec.ts --project=chromium   # single file, one browser
npx playwright test -g "test name"                               # single test by title
pnpm doctor              # react-doctor health scan
pnpm lighthouse          # Lighthouse CI (mobile); lighthouse:desktop for desktop
```

Playwright's `webServer` runs `pnpm run start`, which serves the **production build**. Run `pnpm build` before you test, or keep `pnpm dev` running because tests reuse an existing server on :3000 outside CI. `playwright.config.ts` loads `.env` through dotenv.

After React changes, run `npx react-doctor@latest --verbose --scope changed --base main --include-untracked` and check that the score didn't drop (see `.claude/skills/react-doctor`). Keep `--include-untracked`: without it, new files that aren't committed yet are skipped, and CI then reports issues the local scan missed.

## Architecture notes

- **Next.js 16 App Router, React 19, TypeScript, Tailwind v4.** shadcn/ui primitives live in `src/components/ui`, which ESLint ignores. Use the `@/` path alias for `src/`. Before you write Next.js code, read the version-matched docs in `node_modules/next/dist/docs/`. `next.config.ts` sets `agentRules: false`, so Next won't regenerate AGENTS.md or CLAUDE.md.
- **Opt-in features driven by env vars.** Modules in `src/lib/` read `NEXT_PUBLIC_*` variables and export an `is…Enabled` flag or a value (`analytics.ts`, `email-capture.ts`, `privacy.ts`). If a variable is blank, the related UI doesn't render. See `.env.example` for each variable.
- **Analytics** is PostHog in cookieless mode, initialized in `src/instrumentation-client.ts`. The `/privacy` page builds its text from the same config in `src/lib/analytics.ts`, so change both together.
- **Themes** use `next-themes` through `src/components/theme-provider.tsx`.

## Code style (enforced by ESLint/Prettier)

- Object keys are sorted alphabetically (`sort-keys-fix`), and imports are sorted with `simple-import-sort`.
- Use arrow callbacks (`prefer-arrow-callback`) and template literals instead of string concatenation (`prefer-template`).
- `no-console` gives a warning. Prefix unused variables and arguments with `_`.
- Prettier uses `prettier-plugin-tailwindcss`, which orders class names.

## CI caveats

`.github/workflows/ci.yml` uses pnpm. `pnpm/action-setup` (pinned to a commit SHA) reads the pnpm version from `packageManager` in `package.json`, so bump that field to change the CI pnpm version. Installs run with `--frozen-lockfile`. The jobs are ESLint SARIF, supply-chain (`pnpm audit signatures` plus `pnpm audit --audit-level high`), typecheck, unit tests (Vitest), react-doctor, Playwright (it builds first) and Lighthouse. Shared steps are YAML anchors in the first job, so change them there.

This repo is a blank-mode scaffold of [nextstarter-lite](https://github.com/bill742/nextstarter-lite). Upstream still uses npm, so when you pull template updates, keep the pnpm changes in `ci.yml`, `playwright.config.ts` and the `lighthouserc` files.
