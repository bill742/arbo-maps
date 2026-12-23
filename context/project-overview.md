# 🌳 Arbo Maps — Project Overview

> Turn a budget spreadsheet into an interactive map you can drill into, from the top-level total down to a single line item.

|                 |                                                                                                                                                             |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Status**      | 🚧 Pre-build. The repo is the NextStarter template; no budget features exist yet                                                                            |
| **Spec**        | [`project-spec.md`](../project-spec.md)                                                                                                                     |
| **Roadmap**     | [`context/features/00-roadmap.md`](features/00-roadmap.md)                                                                                                  |
| **Inspiration** | [Visual Town Budget](https://github.com/goinvo/Visual-Town-Budget) · [Dribbble collection](https://dribbble.com/bill1e57/collections/8013908-Visual-budget) |
| **Standards**   | [Coding standards](coding-standards.md) · [AI interaction](ai-interaction.md) · [Current feature](current-feature.md)                                       |

---

## 🎯 Problem and goal

Budgets are hierarchical (fund → department → program → line item), but they're usually shared as flat spreadsheets that are hard to read. The original Visual Town Budget made them explorable, but its CSV format was strict, and failed uploads were hard to diagnose.

**Arbo Maps** rebuilds that idea with a modern stack:

- 📤 Upload a CSV and see it as linked **tables and charts**
- 🔍 **Drill down** through up to 6 levels, with the table and chart always in sync
- 🧭 **Clear errors** that point to the exact row and cell
- 💼 A **freemium** model: a useful free tier, and a Pro tier for heavier and repeat users

## 👥 Users

| User                                                           | Needs                                                          |
| -------------------------------------------------------------- | -------------------------------------------------------------- |
| 🏛️ Government budget managers (city, state/province, national) | Publish an understandable budget for the public and council    |
| 🧮 Accountants                                                 | Quickly explore client or organization budgets; export subsets |
| 🔬 Researchers and analysts                                    | Visualize any hierarchical numeric data, compare periods       |

## ✨ Features

| Feature                                    | Tier                | Phase                                                                        |
| ------------------------------------------ | ------------------- | ---------------------------------------------------------------------------- |
| 🌗 Light and dark mode                     | Free                | [1](features/01-foundation.md)                                               |
| 📄 CSV format docs and samples             | Free                | [2](features/02-csv-format-and-data-model.md)                                |
| 📤 Upload, column mapping, row/cell errors | Free                | [3](features/03-import-and-validation.md)                                    |
| ↔️ RTL display for a dataset's table/chart | Free                | [3](features/03-import-and-validation.md), [4](features/04-visualization.md) |
| 🥧 Synced table + chart drill-down         | Free                | [4](features/04-visualization.md)                                            |
| 🔎 Search and CSV download                 | Free                | [5](features/05-search-and-export.md)                                        |
| 🔐 Accounts and saved datasets             | Free (capped) / Pro | [6](features/06-auth-and-storage.md)                                         |
| 💳 Plans, limits and billing               | —                   | [7](features/07-monetization.md)                                             |
| 🎨 Color themes                            | Pro                 | [8](features/08-pro-features.md)                                             |
| 🤖 AI summaries                            | Pro                 | [8](features/08-pro-features.md)                                             |
| 🚀 Accessibility audit and launch          | —                   | [9](features/09-launch.md)                                                   |

Phases 1 to 5 form the **MVP**: it runs entirely in the browser, with no accounts or backend.

---

## 🏗️ Architecture

### System overview

```mermaid
flowchart LR
    subgraph Browser["🖥️ Browser"]
        U[User] --> UP[Upload & column mapping]
        UP --> P[Parse + validate<br/>src/lib/csv]
        P -->|errors| ER[Error report<br/>row / cell]
        P -->|BudgetDataset| EX[Explorer]
        EX --> T[Drill-down table]
        EX --> C[Donut / sunburst chart]
        EX --> S[Search]
        EX --> D[CSV export]
    end

    subgraph Server["☁️ Next.js server (phase 6+)"]
        SA[Server Actions]
        WH[Webhook route]
        AI[AI summary action]
    end

    subgraph Services["🔌 External services (TBD)"]
        AUTH[(Auth)]
        DB[(Postgres)]
        ST[(File storage)]
        PAY[Payments]
        LLM[AI provider]
    end

    EX -. save / load .-> SA
    SA --> AUTH & DB & ST
    PAY --> WH --> DB
    AI --> LLM
```

### Explorer state

The **selected path** in the URL is the single source of truth. It sits after the `#`, because it holds names from the user's file and browsers never send that part to the server. The table, chart, breadcrumb and search all read and write it, so every view is shareable and the back button works.

```mermaid
flowchart TB
    URL["URL fragment<br/>#type=expense&period=FY2026&node=general-fund/public-works"]
    URL --> H[use-explorer-state hook]
    H --> BC[Breadcrumb]
    H --> TB[Table]
    H --> CH[Chart]
    TB -- row click --> H
    CH -- slice click --> H
    BC -- crumb click --> H
    SR[Search result] --> H
```

### Upload flow

```mermaid
sequenceDiagram
    actor User
    participant UI as Upload UI
    participant Parser as Parser / validator
    participant Explorer
    participant Server as Server Action (phase 6+)

    User->>UI: Drop CSV
    UI->>Parser: File
    Parser->>Parser: Detect delimiter, header, column roles
    Parser-->>UI: Column mapping preview
    User->>UI: Confirm or fix mapping
    UI->>Parser: Mapping
    alt has errors
        Parser-->>UI: ValidationIssue[] (row, column, message)
        UI-->>User: Error report with highlighted cells
    else valid
        Parser-->>Explorer: BudgetDataset
        Explorer-->>User: Table + chart
        opt signed in
            User->>Server: Save
            Server->>Server: Re-validate, check plan limits
            Server-->>User: Saved (stable URL)
        end
    end
```

---

## 📊 Data

### CSV format (proposed)

Text columns on the left are hierarchy levels, broadest first. Numeric columns are periods. `Type`, `Description`, `Notes` and `Code` are optional reserved columns. Full rules: [phase 2](features/02-csv-format-and-data-model.md).

```csv
Type,Fund,Department,Program,FY2024,FY2025,FY2026
expense,General Fund,Public Works,Road Maintenance,1200000,1250000,1300000
expense,General Fund,Public Works,Snow Removal,400000,380000,410000
expense,General Fund,Education,Elementary,5400000,5600000,5900000
revenue,Taxes,Property Tax,,9000000,9300000,9600000
```

How those rows become a tree (FY2026 values; parent totals are computed):

```mermaid
flowchart TB
    R["Expenses<br/>7,610,000"] --> GF["General Fund<br/>7,610,000"]
    GF --> PW["Public Works<br/>1,710,000"]
    GF --> ED["Education<br/>5,900,000"]
    PW --> RM["Road Maintenance<br/>1,300,000"]
    PW --> SN["Snow Removal<br/>410,000"]
    ED --> EL["Elementary<br/>5,900,000"]
```

### App data model (TypeScript, `src/types/budget.ts`)

```ts
interface BudgetNode {
  children: BudgetNode[];
  code?: string;
  description?: string;
  id: string; // stable slug of the path, used in URLs
  level: number; // 0 = root
  name: string;
  notes?: string;
  path: string[]; // names from the root to this node
  source?: { row: number }; // CSV row a leaf came from
  values: Record<string, number>; // keyed by period; a period with no data is left out
}

interface BudgetDataset {
  meta: {
    createdAt: string;
    currency?: string;
    direction: "ltr" | "rtl"; // how the table and chart lay out; the site stays LTR
    levelNames: string[]; // ["Fund", "Department", "Program"]
    periods: string[]; // ["FY2024", "FY2025", "FY2026"]
    title: string;
  };
  // Only the trees the file has: expense and/or revenue (Type column), or all (no Type column)
  trees: Partial<Record<"expense" | "revenue" | "all", BudgetNode>>;
}

interface ValidationIssue {
  column?: string;
  message: string; // plain language, with a suggested fix
  row?: number; // 1-based, matches the spreadsheet
  severity: "error" | "warning";
  value?: string;
}
```

### Database model (draft, phase 6+)

Provider not chosen yet (see [phase 6](features/06-auth-and-storage.md)). Files live in object storage; the database holds metadata.

```mermaid
erDiagram
    USERS ||--|| PROFILES : has
    PROFILES ||--o{ DATASETS : owns
    PROFILES ||--o| SUBSCRIPTIONS : has
    DATASETS ||--o{ AI_SUMMARIES : caches

    USERS {
        uuid id PK
        text email
        timestamptz created_at
    }
    PROFILES {
        uuid id PK "= users.id"
        text display_name
        text plan "free | pro"
        text default_theme
        timestamptz created_at
    }
    DATASETS {
        uuid id PK
        uuid owner_id FK
        text title
        text slug UK
        text visibility "private | link"
        text theme
        text direction "ltr | rtl"
        text_array periods
        text_array level_names
        int row_count
        int file_size_bytes
        text csv_path "storage key"
        text json_path "storage key"
        int version "bumped on file replace"
        timestamptz created_at
        timestamptz updated_at
    }
    SUBSCRIPTIONS {
        uuid id PK
        uuid profile_id FK
        text provider_customer_id
        text provider_subscription_id
        text status "active | past_due | canceled"
        timestamptz current_period_end
    }
    AI_SUMMARIES {
        uuid id PK
        uuid dataset_id FK
        int dataset_version
        text node_id
        text period
        text summary
        timestamptz created_at
    }
```

Storage layout:

```
datasets/{owner_id}/{dataset_id}/original.csv
datasets/{owner_id}/{dataset_id}/data.json
```

Access rules: owners read and write only their own rows and files. `link` datasets are readable by anyone with the URL. All writes go through Server Actions that re-validate the data and check plan limits.

---

## 💳 Plans (draft)

|                                 |  Free   |            Pro            |
| ------------------------------- | :-----: | :-----------------------: |
| In-browser explore (no account) |   ✅    |            ✅             |
| Saved datasets                  | 3 to 5  | Unlimited (or a high cap) |
| Max file size                   |  ~1 MB  |          ~20 MB           |
| Light / dark mode               |   ✅    |            ✅             |
| Color themes                    | Default |        ✅ Several         |
| AI summaries                    |    —    |            ✅             |

Exact numbers and pricing are open. See [phase 7](features/07-monetization.md).

---

## 🧰 Tech stack

| Layer       | Choice                                                                                   | Notes                                          |
| ----------- | ---------------------------------------------------------------------------------------- | ---------------------------------------------- |
| Framework   | [Next.js 16](https://nextjs.org/docs) App Router, [React 19](https://react.dev)          | Docs bundled in `node_modules/next/dist/docs/` |
| Language    | TypeScript (strict)                                                                      | No `any`                                       |
| Styling     | [Tailwind CSS v4](https://tailwindcss.com/docs), [shadcn/ui](https://ui.shadcn.com)      | Tokens in `src/app/globals.css` `@theme`       |
| Themes      | [next-themes](https://github.com/pacocoursey/next-themes)                                | System default                                 |
| Analytics   | [PostHog](https://posthog.com/docs) (cookieless)                                         | `src/instrumentation-client.ts`                |
| Testing     | [Playwright](https://playwright.dev) + [axe-core](https://github.com/dequelabs/axe-core) | Chromium, Firefox, WebKit                      |
| Unit tests  | [Vitest](https://vitest.dev)                                                             | Pure logic, `src/**/*.test.ts`                 |
| Charts      | [D3](https://d3js.org) modules + React SVG                                               | Decided in phase 4                             |
| CSV parsing | TypeScript in the browser with [Papa Parse](https://www.papaparse.com)                   | Decided in phase 3; `src/lib/csv/`             |
| Auth & data | ❓ [Supabase](https://supabase.com/docs) (candidate) or alternatives                     | Decide in phase 6                              |
| Payments    | ❓ Stripe, Paddle or Lemon Squeezy                                                       | Decide in phase 7                              |
| AI          | ❓ TBD                                                                                   | Decide in phase 8                              |

## 🗺️ Routes (planned)

| Route              | Purpose                                | Phase |
| ------------------ | -------------------------------------- | ----- |
| `/`                | Landing page                           | 1     |
| `/docs/csv-format` | CSV format guide and sample files      | 2     |
| `/explore`         | Upload and explore (in browser)        | 3–5   |
| `/d/[slug]`        | Saved dataset                          | 6     |
| `/dashboard`       | User's saved datasets                  | 6     |
| `/account`         | Profile, plan, billing, delete account | 6–7   |
| `/pricing`         | Plan comparison                        | 7     |
| `/privacy`         | Privacy notice (exists)                | —     |

## 📁 Planned source layout

```
src/
├── app/
│   ├── explore/            # upload + explorer
│   ├── d/[slug]/           # saved dataset
│   ├── dashboard/
│   └── docs/csv-format/
├── actions/                # Server Actions (datasets, billing, ai)
├── components/
│   ├── explorer/           # breadcrumb, table, chart, search
│   ├── upload/             # dropzone, column mapping, error report
│   └── ui/                 # shadcn/ui primitives
├── lib/
│   ├── csv/                # parse, detect-columns, validate, build-tree, export
│   ├── csv-format.ts       # format rules (shared by validator + docs)
│   ├── plans.ts            # plan limits
│   └── use-explorer-state.ts
└── types/
    └── budget.ts
```

## ⚖️ Principles

- 🧪 **Prove the core first.** Phases 1 to 5 need no backend
- 🧭 **Errors are a feature.** Every validation issue suggests a fix, and names the row and column when the problem is in a cell
- 🔒 **Never trust the client.** Re-validate and check limits on the server
- ♿ **Accessible by default.** The table is always an alternative to the chart; axe passes on every page
- 🌍 **Direction-agnostic.** The site is English and LTR, but a dataset's table and chart can be RTL. Use logical CSS properties everywhere so any component works inside an RTL container
- ✂️ **Spec first.** Don't build features that aren't in [`project-spec.md`](../project-spec.md)

## ❓ Open decisions

Tracked in the [roadmap](features/00-roadmap.md#open-decisions-across-the-project):

- [x] TypeScript in the browser for the CSV conversion, with Papa Parse (phase 3, decided 2026-12-21)
- [x] D3 modules for the charts, with React rendering the SVG (phase 4, decided 2026-12-22)
- [ ] Supabase or another provider for auth and storage? (phase 6)
- [ ] Payments provider, exact free/Pro limits and pricing (phase 7)
- [ ] AI provider and cost controls (phase 8)
- [x] Vitest for parser and validator unit tests (phase 3, decided 2026-12-21)
- [ ] Other ways to monetize? Ideas only, listed in [phase 7](features/07-monetization.md)

## 📝 Spec notes

Clarifications of [`project-spec.md`](../project-spec.md), which is kept as written:

- **"Password-protected upload page"** is read as user accounts (phase 6). Before then, anyone can upload and explore in the browser.
- **"Converted via a Python script"** is open. The MVP recommendation is TypeScript in the browser, for instant errors and privacy. Python remains an option for large Pro files.
- **"Pie charts"** become a donut for the current level, plus a trend chart across periods. No sunburst (decided 2026-12-22).
- **"Download a copy of the CSV"** means both the original file and an export of the current view (confirm in phase 5).
- **"Support LTR and RTL layouts"** is read as a per-dataset display option: the table and chart can lay out right to left for RTL-language data. The site UI stays English and LTR, and there are no translations (decided 2026-12-20).
- **"A limited number of free uploads"** is read as saved datasets at one time, not uploads per month (confirm in phase 7).
- Spec typos to fix if you edit it: "Year ago" → "Years ago", "paticular", "flexibile", "monitize", "documentation to on".
