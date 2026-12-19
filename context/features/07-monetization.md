# Phase 7: Freemium Tiers and Billing

## Status

Not started

## Goals

- Free and Pro plans as described in the spec, with limits enforced on the server.
- Users can upgrade, manage and cancel a Pro subscription.

## Tiers (from the spec, numbers to confirm)

| Feature                         | Free               | Pro                      |
| ------------------------------- | ------------------ | ------------------------ |
| Saved datasets / uploads        | 3 to 5             | Unlimited, or a high cap |
| Max file size                   | For example 1 MB   | For example 20 MB        |
| Light / dark mode               | Yes                | Yes                      |
| Saved collection of datasets    | Limited to the cap | Yes                      |
| Color themes                    | Default only       | Several (phase 8)        |
| AI summaries                    | No                 | Yes (phase 8)            |
| In-browser explore (no account) | Yes                | Yes                      |

## Decisions

- **Exact limits and price** (monthly and yearly).
- **Does "uploads" mean saved datasets at one time, or uploads per month?** Recommended: saved datasets at one time. It's simpler to explain and enforce.
- **Payments provider.** Stripe is the usual choice (Checkout + Customer Portal + webhooks). Alternatives that act as merchant of record and handle sales tax: Paddle, Lemon Squeezy. As a solo developer selling worldwide, a merchant of record removes a lot of tax work. Confirm, then check current docs with Context7.
- **What happens on downgrade** when a user is over the free cap. Recommended: keep all datasets readable, block new saves until under the cap.

## Sub-features

### 7.1 Plan limits — `feature/plan-limits`

- [ ] One config module (for example, `src/lib/plans.ts`) with the limits per plan.
- [ ] Enforce limits in Server Actions and storage rules (file size, dataset count), not only in the UI.
- [ ] Clear UI when a limit is hit: what the limit is and an upgrade link.

### 7.2 Pricing page — `feature/pricing`

- [ ] `/pricing` with the plan comparison table. Reuse or replace the starter's upsell pieces if they still exist.

### 7.3 Checkout and billing — `feature/billing`

- [ ] Upgrade button starts checkout. Success and cancel pages.
- [ ] Webhook route handler (an API route, per `coding-standards.md`) updates the user's plan. Verify signatures. Make it idempotent.
- [ ] Billing management link (customer portal) on the account page.

## Ideas, not tasks (spec: "Other potential ways to monetize?")

Record ideas here for later; don't build them without adding them to the spec:

- Team/organization plan with shared datasets.
- Embeddable charts for other sites (white-label for Pro).
- Custom domain or branded public budget pages for municipalities.
- One-off paid exports (PDF report).

## Acceptance criteria

- Limits can't be bypassed by calling actions directly.
- Plan changes from the payment provider show up in the app within a minute, and repeated webhook deliveries don't double-apply.

## Tests

- `limits.spec.ts`: free user hits the dataset and size caps.
- Billing tested against the provider's test mode; webhook handler tested with signed sample events.
