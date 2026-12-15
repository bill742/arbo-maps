# Current Feature

## fix/ci-pnpm — Align CI with pnpm

Status: In progress

- Pin pnpm via `packageManager` (`pnpm@11.7.0`) so CI and local installs use the same version
- `pnpm/action-setup` reads the version from `packageManager` and is pinned to a commit SHA (v6.1.1)
- Restore the `supply-chain` job with `pnpm audit signatures` and `pnpm audit --audit-level high`
- Rename the package from `visual-budget-new` to `visual-budget`
- Update CLAUDE.md's CI notes
- Align `context/coding-standards.md` and `context/ai-interaction.md` with the repo's actual setup (pnpm, Playwright, no DB/ORM yet, kebab-case files, Tailwind v4 config)

## History
