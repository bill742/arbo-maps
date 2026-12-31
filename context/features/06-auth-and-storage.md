# Phase 6: Accounts, Auth and Storage

## Status

Not started

## Goals

- The spec's password-protected upload page.
- Users can create an account and keep a collection of saved datasets (the spec lists saved collections as Pro; free users get a limited number, see phase 7).
- Saved datasets get stable, shareable URLs.

## Decisions

### Auth and storage provider

`coding-standards.md`: don't add an auth library, ORM or database client until this is decided.

| Option                                         | Notes                                                                                                                          |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| **Supabase** (spec candidate)                  | Auth, Postgres, file storage and row-level security in one service. One vendor, one bill.                                      |
| Auth library + managed Postgres + blob storage | For example Better Auth or Auth.js, with Neon Postgres and Vercel Blob. More pieces, more control, no vendor lock-in for auth. |
| Hosted auth (Clerk) + Postgres + blob storage  | Fastest polished auth UI. Per-user pricing grows with the free tier.                                                           |

Recommended: **Supabase**, unless there's a reason to avoid one vendor. It covers auth, data, files and access rules in one place, which suits a solo developer. Confirm before you start, then check current docs with Context7.

### Other decisions

- **What "password protected" means.** Recommended: normal user accounts (email + password, magic link, optional OAuth). Uploading and saving require sign-in. Trying samples and in-browser exploring (phases 3 to 5) stays public. Confirm.
- **Dataset visibility.** Private by default. Optional "anyone with the link" sharing. Public listing is out of scope.
- **What to store.** Recommended: the original CSV (for download), the generated JSON (for fast loading) and metadata.

## Data model (draft)

The full diagram is in [`project-overview.md`](../project-overview.md#database-model-draft-phase-6). Keep the two in step.

- `profiles`: id, display name, plan (free/pro), default theme, created at.
- `datasets`: id, owner id, title, slug, visibility, theme, periods, level names, row count, file size, CSV and JSON storage keys, version, created/updated at.
- `subscriptions` (phase 7) and `ai_summaries` (phase 8) are added by later phases.
- Storage: `datasets/{owner}/{id}/original.csv` and `datasets/{owner}/{id}/data.json`.
- Access rules so users can only read and write their own rows and files; shared datasets are readable through the link only.

## Sub-features

### 6.1 Auth — `feature/auth`

- [ ] Sign up, sign in, sign out, password reset, email verification.
- [ ] Protect upload and save routes (in Next.js proxy/middleware and in every Server Action, not only in the UI).
- [ ] Account page: profile, plan, delete account (deletes all data and files).

### 6.2 Save and load datasets — `feature/save-datasets`

- [ ] "Save" from the explorer: uploads the original CSV and the JSON, creates the dataset row. Server Actions return `{ success, data, error }`.
- [ ] Re-validate on the server before saving (never trust the client's parse).
- [ ] Route `/d/[slug]` renders a saved dataset in the explorer (server component loads the JSON). Show loading skeletons for the chart and table (moved from phase 4).
- [ ] Rename, replace the file (re-upload), delete.

### 6.3 Dashboard — `feature/dashboard`

- [ ] `/dashboard`: list of saved datasets as cards (title, periods, last updated), with hover states and skeletons.
- [ ] Empty state that points to upload and the samples.

### 6.4 Sharing — `feature/share-dataset` (not in the spec: confirm before building)

- [ ] Toggle a dataset between private and "anyone with the link". Copy link with a toast.
- [ ] "Copy link" in the explorer copies the current view (moved from phase 5). The view is already in the URL, so it opens the same level, period and item.

### 6.5 Privacy update — `chore/privacy-uploads`

- [ ] Update `/privacy` (and `src/lib/privacy.ts`) to cover accounts and uploaded data: what is stored, where, how long, and how to delete it.

## Acceptance criteria

- A signed-out user cannot read or change anyone's private dataset, through the UI or by calling actions/URLs directly.
- Deleting an account removes its rows and files.

## Tests

- `auth.spec.ts`: sign up/in/out, protected routes redirect.
- `datasets.spec.ts`: save, reload by URL, rename, delete, share toggle, access denied for another user.
- Use a separate test project/database for Playwright.
