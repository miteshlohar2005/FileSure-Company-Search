# FileSure – Intelligent Company Search

A client-side React + TypeScript application for searching 600 Indian company records by registered company name, former name (`old_name`), or Corporate Identification Number (`company_number` / CIN), with state and status filtering.

All processing runs in the browser with no backend, database, or external API dependencies.

## Features

- **Enterprise search interface** built with React 19, TypeScript, and **Tailwind CSS v4** (`@import "tailwindcss";` + `@theme` design tokens).
- **Color palette & typography**: Primary navy (`#142B4D`), primary blue (`#2563EB`), canvas (`#F8FAFC`), white cards (`#FFFFFF`), dark text (`#0F172A`), muted text (`#64748B`), borders (`#E2E8F0`), crisp sans-serif + monospace CIN typography.
- **Homepage overview**: Original FileSure brand header and favicon, centered hero, aligned search bar with blue Search button, dynamic state/status filters, clickable real-dataset example queries, dynamically calculated dataset statistics (`computeStats`), search guidance cards, and fictional-dataset disclaimer footer.
- **Rich company cards**: Registered name, monospace CIN with working copy button, former name when present, state, formatted incorporation date, accessible status badges, Indian-currency paid-up capital (`Intl.NumberFormat('en-IN')`), duplicate-name counter badges, and match explanations.
- **Hybrid search engine (Phase 2 preserved untouched)**: Exact CIN, punctuation-normalized exact current and former name (preserving collisions), filter-only empty queries, and lazily cached Fuse.js Bitap fuzzy matching.

## Dataset

Source file: `public/data/companies.csv` (preserved unmodified from the root `companies.csv`).

| Metric | Value |
|---|---|
| Total records / unique `company_number` | 600 |
| Unique company names | 424 |
| Duplicate name groups (≥ 2 records) | 132 |
| Records with `old_name` | 90 |
| Records without `old_name` | 510 |
| States / Union Territories | 10 |
| Statuses | 4 (`Active`, `Strike Off`, `Amalgamated`, `Under Liquidation`) |
| `old_name` colliding with another record's current `name` | 30 |

Each record is uniquely identified and deduplicated by `company_number`, never by `name`.

## Project Structure

```text
src/
├── components/
│   ├── Header.tsx                        # Branded sticky header (original FileSure mark)
│   ├── SearchBar.tsx                     # Search input, Search button, dynamic state/status filters
│   └── CompanyCard.tsx                   # Result card with status badge, INR capital, copy CIN
├── types/
│   └── company.ts                        # Company, CompanyStatus, DatasetStats interfaces
├── data/
│   ├── csvUtils.ts                       # parseCsvContent, computeStats, loadCsvFromPath
│   └── __tests__/csvUtils.test.ts        # 8 CSV parsing & stats unit tests
├── search/
│   ├── useSearch.ts                      # performSearch, normalization, Fuse.js index cache
│   └── __tests__/
│       ├── search.test.ts                # 31 baseline search unit tests
│       └── search.regression.test.ts     # 18 Phase 2 regression tests
├── index.css                             # Tailwind CSS v4 (@import "tailwindcss"; + @theme)
└── App.tsx                               # Loads /data/companies.csv once; separates allCompanies from results

public/
├── favicon.svg                           # Original FileSure favicon
└── data/companies.csv                    # 600-record fictional sample dataset

scripts/
├── evaluate-search.ts                    # 38-query relevance evaluation & algorithm comparison
└── benchmark-search.ts                   # performance.now() latency benchmark on all 600 records
```

## Search Architecture & Accuracy

`performSearch(companies, rawQuery, filters)` executes in priority order:

1. **Empty / whitespace query**: returns `[]` with no filters, or matching companies (`matchType: "filter_only"`) when state/status filters are active.
2. **Oversized query (`> 100` chars)**: returns `[]`.
3. **Stage 1 — Exact `company_number`** (case-insensitive short-circuit).
4. **Stages 2 & 3 — Exact current `name` and `old_name`** (punctuation-normalized via `normalizeQuery()`, combined so collisions are preserved).
5. **Single-character query**: token prefix match on `name`.
6. **Stage 4 — Weighted Fuse.js fuzzy search** (`WeakMap`-cached per array reference; weights `company_number: 3`, `name: 2`, `old_name: 1.5`, `threshold: 0.35`, `ignoreLocation: true`, `minMatchCharLength: 2`).
7. **Deduplication & filtering**: deduplicates by `company_number`, applies AND logic for `state` and `status`, computes `DatasetStats` on filtered results.

### Measured Evaluation (`scripts/evaluate-search.ts`)

| Algorithm | Top-1 (unambig) | Top-5 (unambig) | Multi/Duplicate Recall | Noise FPs | Eval Avg Latency |
|---|---:|---:|---:|---:|---:|
| Baseline custom positional scorer | 24/32 (75.0%) | 26/32 (81.3%) | 22/23 (95.7%) | 0 | 5.024 ms |
| Standalone Fuse.js (`threshold=0.35`) | 31/32 (96.9%) | 32/32 (100.0%) | 23/23 (100.0%) | 0 | 27.351 ms |
| **Hybrid `performSearch` (selected)** | **31/32 (96.9%)** | **32/32 (100.0%)** | **23/23 (100.0%)** | **0** | **12.289 ms** |

### Performance Benchmark (`scripts/benchmark-search.ts`)

600 records, 20 warm-up passes + 100 iterations × 15 queries (`1,500` measured executions, `performance.now()`, Node `v24.14.0`, `win32 x64`):

| Engine | Prep / Index Time | Min | Average | Median (P50) | P95 | Max |
|---|---:|---:|---:|---:|---:|---:|
| Baseline custom scorer | 0.000 ms | 1.2155 ms | 3.5239 ms | 3.4701 ms | 8.7022 ms | 23.6405 ms |
| Standalone Fuse.js (`0.35`) | 1.737 ms | 6.6470 ms | 19.0792 ms | 13.2720 ms | 48.1634 ms | 88.5595 ms |
| **Hybrid `performSearch` (current)** | 0.000 ms (lazy cached) | **0.3664 ms** | **6.5637 ms** | **0.9835 ms** | **23.7880 ms** | **51.5612 ms** |

## Development & Testing Commands

Run all commands from `filesure-search/`:

```bash
npm install                        # Install dependencies
npm run dev                        # Start Vite dev server
npm run lint                       # Run oxlint (0 warnings, 0 errors)
npx tsc -b                         # TypeScript project build check
npx vitest run --reporter=verbose  # Run all 57 unit & regression tests
npm run build                      # TypeScript check + Vite production build
npm run preview                    # Preview production dist/ build
node scripts/evaluate-search.ts    # Run 38-query relevance evaluation
node scripts/benchmark-search.ts   # Run 1,500-execution performance benchmark
```

## Known Limitations

- **Zero LLP records in dataset**: `companies.csv` contains only `Private Limited` / `Pvt Ltd` and `Limited` companies.
- **Exact-match short-circuiting**: Exact current/former name queries return exact matches only (collisions on the exact same name are preserved, but merely similar names are hidden).
- **No phonetic matching or transliteration**: Fuse.js uses Bitap edit distance, not Soundex/Metaphone.
- **Live visual verification status**: See [PHASE3_AUDIT.md](./PHASE3_AUDIT.md) — automated Chrome screenshot verification requires Chrome remote debugging enabled (`chrome://inspect/#remote-debugging`).
