# FileSure – Intelligent Company Search

An enterprise company research workspace built with React, TypeScript, and Tailwind CSS v4 for searching 600 fictional Indian company records by registered company name, former name (`old_name`), or Corporate Identification Number (`company_number` / CIN), with state/status filtering, dual table/card result views, live dataset analytics, and side-by-side company comparison.

Live deployment: https://filesure-company-search-theta.vercel.app/

## Design & Layout (Phase 6 Workspace)

- **Compact dark navy top bar** (`#142B40`) with original FileSure ledger+lens mark, workspace title, mobile navigation drawer button, and rectangular `Demo Dataset` tag.
- **Persistent desktop sidebar** (mobile slide-over drawer on `< 1024px`) with real working actions:
  - **Company Search** — focuses the `Company Directory` search field.
  - **Dataset Overview** — interactive breakdown of statuses, states/UTs, and duplicate registered names (click any row to filter/search).
  - **Compare Companies (`n/3`)** — opens the comparison dialog or prompts selection when empty.
  - Compact live **Registry Summary** metrics.
- **Consistent card-based results**: Clean responsive `CompanyCard` grid across all devices (`1` column on mobile, `2` columns on tablet/small laptop, `3` columns on desktop `>= 1280px`), with single results constrained to `max-w-lg`, legal-suffix-aware highlighting, aligned actions, and side-by-side comparison `<table>` preserved inside `ComparisonPanel`.
- **Design system**: Deep navy `#142B40`, muted teal `#176D64`, slate background `#F5F6F8`, white surface `#FFFFFF`, borders `#DCE1E6`, secondary text `#657480` on white / `#566470` on canvas (WCAG 2.1 AA verified), monospace CINs, tabular INR currency, restrained `4–8px` corner radii.

## Search Engine & Verified Metrics (Phase 2 Preserved)

`performSearch(companies, rawQuery, filters)` combines deterministic exact matching with cached Fuse.js Bitap fuzzy matching:

1. Empty/whitespace query → `[]` (no filters) or `filter_only` matches (active filters).
2. Over-length query (`> 100` chars) → `[]` with amber shorten/clear recovery card.
3. Stage 1 — Exact `company_number` (case-insensitive).
4. Stages 2 & 3 — Punctuation-normalized exact current `name` and former `old_name` (combined to preserve collisions).
5. Single-character query → token prefix match on `name`.
6. Stage 4 — Weighted Fuse.js (`company_number: 3`, `name: 2`, `old_name: 1.5`, `threshold: 0.35`, `WeakMap`-cached per array reference).
7. Deduplication by `company_number`, AND filtering on `state` + `status`, and dynamic `DatasetStats`.

- **Relevance (`node scripts/evaluate-search.ts`, 38 locked factual queries + 3 noise probes)**: **31/32 (96.9%) Top-1**, **32/32 (100.0%) Top-5**, **23/23 (100.0%) multi/duplicate recall**, **0 noise false positives**.
- **Performance (`node scripts/benchmark-search.ts`, 600 records, 1,500 executions)**: Phase 2 unloaded Median **`0.9835 ms`**, Average **`6.5637 ms`**, P95 **`23.7880 ms`**.

## Dataset

`public/data/companies.csv` (byte-for-byte identical to root `companies.csv`, SHA-256 `fad7d590ec092e0fd3c67a2cd499b39f7e7a84906cfc5357fde6277b1a572e09`, `61,117` bytes) contains **fictional sample data**:

- **600** records / **600** unique `company_number` values
- **424** unique registered names (**132** duplicate name groups)
- **90** records with `old_name` (**510** without)
- **10** states / union territories · **4** statuses (`Active`, `Amalgamated`, `Strike Off`, `Under Liquidation`)

## Project Structure

```text
filesure-search/
├── index.html                                # Title, meta description, theme color (#142B40)
├── public/
│   ├── favicon.svg                           # Original FileSure navy+teal SVG icon
│   └── data/companies.csv                    # 600-record fictional sample dataset
├── scripts/
│   ├── evaluate-search.ts                    # 38-query relevance evaluation
│   └── benchmark-search.ts                   # performance.now() latency benchmark
├── src/
│   ├── components/
│   │   ├── Header.tsx                        # Dark navy top bar + mobile menu trigger
│   │   ├── Sidebar.tsx                       # Desktop sidebar + accessible mobile drawer
│   │   ├── SearchBar.tsx                     # Compact search & filter toolbar
│   │   ├── CompanyCard.tsx                   # Responsive card view (single result presentation)
│   │   ├── DatasetOverview.tsx               # Interactive status/state/duplicate breakdown
│   │   ├── ComparisonPanel.tsx               # Sticky tray + focus-trapped dialog (max 3)
│   │   └── __tests__/
│   │       ├── App.interaction.test.tsx      # 9 UI & comparison accessibility tests
│   │       └── Workspace.phase6.test.tsx     # 6 card-grid, highlighting & navigation tests
│   ├── data/                                 # CSV parsing + 8 unit tests
│   ├── search/                               # Hybrid engine + 49 tests
│   ├── utils/                                # Presentation helpers + 15 tests
│   ├── types/company.ts
│   ├── index.css                             # Tailwind CSS v4 @theme tokens
│   └── App.tsx
└── PHASE1_AUDIT.md … PHASE6_UI_REFINEMENT.md
```

## Development & Verification Commands

```bash
cd filesure-search
npm ci                             # Clean install from package-lock.json
npm run dev                        # Start Vite dev server
npm run lint                       # Run oxlint (0 warnings, 0 errors)
npx tsc -b                         # TypeScript project build check
npx vitest run                     # Run all 87 tests across 6 test files
npm run build                      # TypeScript check + production build (dist/)
npm run preview                    # Preview production dist/ build
node scripts/evaluate-search.ts    # Run 38-query relevance evaluation
node scripts/benchmark-search.ts   # Run 1,500-execution performance benchmark
```

## Vercel Deployment Settings

| Setting | Value |
|---|---|
| Framework Preset | `Vite` |
| Root Directory | `filesure-search` |
| Install Command | `npm ci` |
| Build Command | `npm run build` |
| Output Directory | `dist` |

## Documentation & Audits

- [PHASE1_AUDIT.md](./PHASE1_AUDIT.md) · [PHASE2_AUDIT.md](./PHASE2_AUDIT.md) · [PHASE3_AUDIT.md](./PHASE3_AUDIT.md) · [PHASE4_AUDIT.md](./PHASE4_AUDIT.md) · [PHASE5_AUDIT.md](./PHASE5_AUDIT.md) · [PHASE6_UI_REFINEMENT.md](./PHASE6_UI_REFINEMENT.md) · [FINAL_UI_POLISH.md](./FINAL_UI_POLISH.md)
