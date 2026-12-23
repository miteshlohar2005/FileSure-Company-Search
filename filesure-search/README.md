# FileSure – Intelligent Company Search

A client-side React + TypeScript application for searching 600 fictional Indian company records by registered company name, former name (`old_name`), or Corporate Identification Number (`company_number` / CIN), with state/status filtering and optional side-by-side company comparison.

## Problem Statement

Corporate registries routinely contain duplicate registered names across states, renamed entities whose former names still circulate, punctuation variations (such as `(India)`), and user typos in both company names and 21-character CINs. Naive substring search fails on typos, drops former-name collisions, and merges distinct companies that share a name.

## Solution

FileSure Company Search runs a deterministic + fuzzy hybrid search engine entirely in the browser:

- Exact `company_number` matching takes top priority regardless of casing.
- Punctuation-normalized exact matching checks **both** current `name` and former `old_name` and preserves collisions across both.
- Weighted Bitap fuzzy matching via Fuse.js (`WeakMap`-cached per dataset array) handles insertions, deletions, transpositions, partial names, former-name typos, and CIN typos with zero false positives on noise probes.
- Every record stays uniquely keyed and deduplicated by `company_number` — duplicate names are never collapsed.

## Key Features

- **Hybrid search**: Exact CIN, exact current/former name, former-name collision preservation, partial name, CIN typo tolerance, and filter-only empty queries.
- **Enterprise responsive UI** (Tailwind CSS v4 `@import "tailwindcss";` + `@theme`): Navy `#142B4D`, blue `#2563EB`, canvas `#F8FAFC`, white cards `#FFFFFF`, WCAG 2.1 AA-verified contrast (`4.55:1`–`17.06:1`).
- **Clear result differentiation**: Subtle `Best match` indicator (only for multi-result approximate matches), plain-language match explanations, case-preserving query highlighting, semantic status icons + badges, INR-formatted paid-up capital (`Intl.NumberFormat('en-IN')`), copy CIN with success/failure feedback, and clear duplicate summaries (e.g., `"5 companies share this registered name."`).
- **Optional company comparison (up to 3 records)**: Sticky comparison tray, duplicate-CIN prevention, persistence across queries, accessible modal dialog with focus trapping, `Escape` closing, backdrop click, focus restoration, desktop side-by-side table, and mobile stacked cards.
- **Accessibility & usability**: Semantic HTML, visible focus indicators, polite `aria-live` announcements, `prefers-reduced-motion` support, Enter-key submission, individually removable active filter chips, over-length query guidance (`> 100` chars), and actionable no-result recovery.
- **Privacy & zero backend**: Runs 100% client-side with no API keys, authentication, database, or paid services.

## Technology Stack

| Layer | Technology |
|---|---|
| UI Framework | React `19.3.1`, TypeScript `~7.1.2` |
| Styling | Tailwind CSS `4.3.5` (`@tailwindcss/vite`) |
| Search Engine | Hybrid deterministic + Fuse.js `7.5.0` |
| Icons | `lucide-react` `1.96.0` |
| Build Tool | Vite `8.4.5` |
| Testing & Linting | Vitest `5.1.2` (`jsdom`), Oxlint `1.98.0` |

## Architecture

```text
filesure-search/
├── index.html                                # Title, meta description, theme color, favicon
├── public/
│   ├── favicon.svg                           # Original FileSure SVG icon
│   └── data/companies.csv                    # 600-record fictional sample dataset (SHA-256 verified)
├── scripts/
│   ├── evaluate-search.ts                    # 38-query relevance evaluation & algorithm comparison
│   └── benchmark-search.ts                   # performance.now() latency benchmark on all 600 records
├── src/
│   ├── components/
│   │   ├── Header.tsx                        # Sticky header, original logo mark, "Demo Dataset" badge
│   │   ├── SearchBar.tsx                     # Aligned search input, length warning, Search button, filters
│   │   ├── CompanyCard.tsx                   # Result card, highlights, status icon/badge, copy CIN, compare
│   │   ├── ComparisonPanel.tsx               # Tray + accessible focus-trapped dialog (desktop & mobile)
│   │   └── __tests__/App.interaction.test.tsx # 9 React DOM UI & comparison accessibility tests
│   ├── data/
│   │   ├── csvUtils.ts                       # parseCsvContent, computeStats, loadCsvFromPath
│   │   └── __tests__/csvUtils.test.ts        # 8 CSV parsing & stats unit tests
│   ├── search/
│   │   ├── useSearch.ts                      # performSearch, normalization, WeakMap-cached Fuse.js
│   │   └── __tests__/
│   │       ├── search.test.ts                # 31 baseline search unit tests
│   │       └── search.regression.test.ts     # 18 Phase 2 regression tests
│   ├── utils/
│   │   ├── resultPresentation.ts             # Best match, explanations, highlights, duplicates, formatting
│   │   └── __tests__/resultPresentation.test.ts # 14 Phase 4 UX helper regression tests
│   ├── types/company.ts                      # Company, CompanyStatus, DatasetStats interfaces
│   ├── index.css                             # Tailwind CSS v4 + @theme + reduced-motion rule
│   └── App.tsx                               # Main state, live announcements, layout
└── PHASE1_AUDIT.md … PHASE5_AUDIT.md         # Full audit trail
```

## Search Algorithm & Evaluation

`performSearch(companies, rawQuery, filters)` executes in priority order:

1. Empty/whitespace query → `[]` (no filters) or matching companies (`matchType: "filter_only"`) when filters are active.
2. Oversized query (`> 100` chars) → `[]` (UI shows amber shortening/clear guidance).
3. Stage 1 — Exact `company_number` (case-insensitive short-circuit).
4. Stages 2 & 3 — Exact current `name` and exact former `old_name` (punctuation-normalized, combined so collisions are preserved).
5. Single-character query → token prefix match on `name`.
6. Stage 4 — Weighted Fuse.js fuzzy search (`company_number: 3`, `name: 2`, `old_name: 1.5`, `threshold: 0.35`, `ignoreLocation: true`, `minMatchCharLength: 2`).
7. Deduplication by `company_number`, AND filtering on `state` + `status`, and dynamic `DatasetStats` computation.

### Measured Search Accuracy (`node scripts/evaluate-search.ts`)

38 locked factual queries derived from `companies.csv` (32 unambiguous + 6 multi/duplicate/collision) plus 3 noise probes:

| Metric | Baseline Custom Scorer | Standalone Fuse.js (`0.35`) | Hybrid `performSearch` (Final) |
|---|---:|---:|---:|
| Top-1 (unambiguous) | 24/32 (75.0%) | 31/32 (96.9%) | **31/32 (96.9%)** |
| Top-5 (unambiguous) | 26/32 (81.3%) | 32/32 (100.0%) | **32/32 (100.0%)** |
| Multi/duplicate recall | 22/23 (95.7%) | 23/23 (100.0%) | **23/23 (100.0%)** |
| Noise false positives | 0 | 0 | **0** |

### Measured Performance (`node scripts/benchmark-search.ts`)

600 records, 20 warm-up passes + 100 iterations × 15 queries (`1,500` measured executions, `performance.now()`, Node `v24.14.0`, `win32 x64`, `13th Gen Intel(R) Core(TM) i5-1334U`, `15.7 GB` RAM):

| Engine | Run Context | Median (P50) | Average | P95 | Max |
|---|---|---:|---:|---:|---:|
| Hybrid `performSearch` | Phase 2 unloaded | **0.9835 ms** | **6.5637 ms** | **23.7880 ms** | 51.5612 ms |
| Hybrid `performSearch` | Phase 5 concurrent load | 2.1007 ms | 21.4266 ms | 77.9226 ms | 126.4476 ms |
| Standalone Fuse.js (`0.35`) | Phase 2 unloaded | 13.2720 ms | 19.0792 ms | 48.1634 ms | 88.5595 ms |

## Dataset Details

All 600 records in `companies.csv` and `public/data/companies.csv` are **fictional sample data** for demonstration purposes (verified byte-for-byte identical, SHA-256 `fad7d590ec092e0fd3c67a2cd499b39f7e7a84906cfc5357fde6277b1a572e09`, `61,117` bytes):

- **600** total records / **600** unique `company_number` values
- **424** unique registered company names (**132** duplicate name groups)
- **90** records with former names (`old_name`) / **510** without
- **10** states / union territories
- **4** statuses (`Active`, `Amalgamated`, `Strike Off`, `Under Liquidation`)

## Local Setup & Commands

```bash
cd filesure-search
npm ci                             # Clean install from package-lock.json
npm run dev                        # Start local Vite dev server
npm run lint                       # Run oxlint (0 warnings, 0 errors)
npx tsc -b                         # TypeScript project build check
npx vitest run --reporter=verbose  # Run all 80 unit, regression & UI tests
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

No environment variables, API keys, or serverless functions are required.

## Design Decisions & Known Limitations

- **Hybrid exact + cached Fuse.js**: Delivers identical accuracy to standalone Fuse.js while avoiding Fuse execution on exact CIN/name/former-name lookups.
- **No government affiliation**: FileSure is a demonstration company-search prototype using synthetic CSV records.
- **Zero LLP records in dataset**: `companies.csv` contains only `Private Limited` / `Pvt Ltd` and `Limited` records.
- **Exact-match short-circuiting**: Preserves collisions on identical current/former names, but hides merely similar non-exact names.
- **Unused template files / dependencies**: `papaparse` / `@types/papaparse` remain in `package.json`, and `public/icons.svg` plus `src/assets/*` remain from initial Vite scaffolding; none are imported or loaded at runtime.
- **Manual visual check pending**: Automated Chrome DevTools verification could not run in this environment because remote debugging (`DevToolsActivePort`) is disabled; see [PHASE5_AUDIT.md](./PHASE5_AUDIT.md).

## Audit Trail

- [PHASE1_AUDIT.md](./PHASE1_AUDIT.md) · [PHASE2_AUDIT.md](./PHASE2_AUDIT.md) · [PHASE3_AUDIT.md](./PHASE3_AUDIT.md) · [PHASE4_AUDIT.md](./PHASE4_AUDIT.md) · [PHASE5_AUDIT.md](./PHASE5_AUDIT.md)
