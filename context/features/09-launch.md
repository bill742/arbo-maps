# Phase 9: Polish, Accessibility and Launch

## Status

Not started

## Goals

- A final quality pass across the whole app before a public launch.
- Many of these checks also run during each phase; this phase is the full audit.

## Sub-features

### 9.1 Accessibility audit — `chore/a11y-audit`

- [ ] Axe on every route in light and dark, and on the explorer with an RTL dataset.
- [ ] Retry the axe scan skipped in Firefox (see [Known issues](00-roadmap.md#known-issues-to-revisit)).
- [ ] Full keyboard pass: upload, column mapping, drill-down, search, export, billing.
- [ ] Screen reader pass (VoiceOver) on the explorer.
- [ ] Charts: the table is always available as an alternative; contrast of every theme palette.

### 9.2 RTL dataset pass — `chore/rtl-pass`

- [ ] The explorer checked with RTL datasets (Arabic and Hebrew samples): charts, breadcrumbs, tooltips, search results and number formats.
- [ ] The site UI stays English and LTR; translations are out of scope (decided 2026-12-20).

### 9.3 Performance — `chore/performance`

- [ ] Lighthouse CI (mobile and desktop) meets the existing thresholds on the landing page, docs and explorer.
- [ ] Explorer bundle: chart and parser code load only on `/explore` and dataset pages.
- [ ] Large-file test at the Pro size limit.

### 9.4 Error handling and empty states — `chore/error-states`

- [ ] Friendly error pages and boundaries for the explorer, dashboard and billing.
- [ ] Every action has a success or failure toast.

### 9.5 Docs and marketing — `feature/launch-content`

- [ ] Landing page with screenshots or a live sample, the feature list and pricing.
- [ ] Help: CSV format (phase 2), FAQ, how sharing and privacy work.
- [ ] SEO: metadata, Open Graph image, sitemap. (JSON-LD was removed in phase 1; if structured data is added back, HTML-escape it for inline `<script>` tags.)

### 9.6 Production readiness — `chore/production`

- [ ] Environment variables documented in `.env.example`.
- [ ] Security review (`/security-review`): auth checks, access rules, upload validation, webhook verification, CSV formula injection.
- [ ] Backups and data deletion confirmed for the storage provider.
- [ ] Analytics events for key actions (upload, save, upgrade), within the cookieless PostHog setup and the privacy page.

## Acceptance criteria

- All CI jobs green. Lighthouse and react-doctor scores at or above their baselines.
- No open security findings rated high.
