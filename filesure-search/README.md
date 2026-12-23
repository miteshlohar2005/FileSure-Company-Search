# FileSure – Intelligent Company Search

A client-side React + TypeScript application for searching 600 Indian company records by registered company name, former name (`old_name`), or Corporate Identification Number (`company_number` / CIN), with state and status filtering.

All processing runs in the browser with no backend, database, or external API dependencies.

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

## Search Architecture

```text
src/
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
└── App.tsx                               # Loads /data/companies.csv once; separates allCompanies from results

scripts/
├── evaluate-search.ts                    # 38-query relevance evaluation & algorithm comparison
└── benchmark-search.ts                   # performance.now() latency benchmark on all 600 records
```

### Data Flow

1. On mount, `App.tsx` fetches `/data/companies.csv`, parses it with `parseCsvContent()`, and stores the full dataset in `allCompanies` state.
2. When the user submits a search or presses Enter, `performSearch(allCompanies, query, filters)` runs without mutating `allCompanies`.
3. Matching results are stored in `results` (`SearchResultItem[]`), each containing `{ company, matchType, metadata }`, and rendered using `item.company.*`.
4. A `WeakMap<Company[], Fuse<Company>>` inside `useSearch.ts` lazily caches the Fuse.js index per `companies` array reference.

## Normalization Rules

`normalizeQuery(text)` performs:

1. Trim leading and trailing whitespace.
2. Convert to lowercase.
3. Collapse consecutive whitespace runs into a single space.
4. Strip non-word, non-space punctuation characters (e.g. `Girnar Infra (India) Limited` → `girnar infra india limited`).
5. Trim again.

`getNameStem(name)` applies `normalizeQuery(name)` and strips common legal suffixes (`private limited`, `pvt ltd`, `limited`, `ltd`) while leaving `LLP` intact so it stays distinguishable from corporate suffixes.

Exact-match stages normalize both the query and candidate `company.name` / `company.old_name` values so names containing punctuation (such as parentheses) match reliably.

## Relevance Ranking

`performSearch(companies, rawQuery, filters)` executes in priority order:

1. **Empty / whitespace query**:
   - No active filters → returns `[]`.
   - Active `state` and/or `status` filters → returns all matching companies with `matchType: "filter_only"`.
2. **Oversized query (`> 100` chars)**: returns `[]`.
3. **Stage 1 — Exact `company_number`** (case-insensitive). If matched, short-circuits to exact CIN matches (`exact_company_number`).
4. **Stages 2 & 3 — Exact current `name` and exact `old_name`** (punctuation-normalized). When either matches, **both** sets are combined so former-name collisions (e.g. `Udayan Healthcare Limited` matching 2 current companies and 1 renamed company) are not hidden.
5. **Single-character query**: token prefix match on `name` to avoid noisy single-letter fuzzy results.
6. **Stage 4 — Weighted fuzzy search via Fuse.js**:
   - Keys and weights: `company_number` (3.0), `name` (2.0), `old_name` (1.5)
   - Options: `threshold: 0.35`, `ignoreLocation: true`, `includeScore: true`, `minMatchCharLength: 2`
7. **Deduplication & filtering**: deduplicates by `company_number`, applies AND logic for `filters.state` and `filters.status`, and computes `DatasetStats` on the filtered result set.

## Algorithm Comparison & Selection

Both algorithms were evaluated against the exact same 38 locked factual queries (32 unambiguous + 6 multi/duplicate/collision) plus 3 noise probes using `scripts/evaluate-search.ts`:

| Algorithm | Top-1 (unambig) | Top-5 (unambig) | Multi/Duplicate Recall | Noise FPs | Eval Avg Latency |
|---|---:|---:|---:|---:|---:|
| Baseline custom positional scorer | 24/32 (75.0%) | 26/32 (81.3%) | 22/23 (95.7%) | 0 | 5.024 ms |
| Standalone Fuse.js (`threshold=0.35`) | 31/32 (96.9%) | 32/32 (100.0%) | 23/23 (100.0%) | 0 | 27.351 ms |
| **Hybrid `performSearch` (selected)** | **31/32 (96.9%)** | **32/32 (100.0%)** | **23/23 (100.0%)** | **0** | **12.289 ms** |

### Why Hybrid (Exact Short-Circuit + Cached Fuse.js) Was Selected

- **Baseline custom failures**: All 8 typo failures returned all 600 companies in CSV order because generic stop-word tokens (`limited`, `private`, `india`) matched inside `prefixToken` ahead of `fuzzySet`, and positional character equality broke on insertions, deletions, and transpositions. Exact-name short-circuiting also hid the former-name match on `Udayan Healthcare Limited` (2/3 recall).
- **Fuse.js advantage**: Fuse.js (`^7.5.0`, already a project dependency) jumped Top-1 accuracy from **75.0% → 96.9%**, Top-5 from **81.3% → 100.0%**, and multi/duplicate recall from **95.7% → 100.0%** with **0** false positives on noise probes (`NonExistent Company`, `asdfghjklzxcvbnm`, `Quantum Blockchain LLP`).
- **Only non-Top-1 case**: `[G2]` partial query `"Harbourly Software"` returned `Harbourly Software Private Limited` (`U17836GJ2005PTC139045`, shorter exact prefix) at #1 and the pre-selected target `Harbourly Software India Private Limited` (`U34882MH2008PTC103151`) at #2 (still inside Top-5).
- **Hybrid speed win**: Keeping exact stages ahead of cached Fuse.js delivers identical accuracy to standalone Fuse.js while cutting median latency by **13.5×** and average latency by **2.9×** in the benchmark.

## Performance Benchmark

Measured with `node scripts/benchmark-search.ts` using `performance.now()`:

- **Dataset**: 600 records (`public/data/companies.csv`, CSV read+parse: `2.200 ms`)
- **Environment**: Node `v24.14.0`, `win32 x64`, `13th Gen Intel(R) Core(TM) i5-1334U` (12 logical cores), `15.7 GB` RAM
- **Methodology**: 20 warm-up passes, then 100 timed iterations across 15 representative queries (`1,500` measured executions per engine)

| Engine | Prep / Index Time | Min | Average | Median (P50) | P95 | Max |
|---|---:|---:|---:|---:|---:|---:|
| Baseline custom positional scorer (pre-upgrade) | 0.000 ms | 1.2155 ms | 3.5239 ms | 3.4701 ms | 8.7022 ms | 23.6405 ms |
| Standalone Fuse.js (`threshold=0.35`) | 1.737 ms | 6.6470 ms | 19.0792 ms | 13.2720 ms | 48.1634 ms | 88.5595 ms |
| **Hybrid `performSearch` (current)** | 0.000 ms* | **0.3664 ms** | **6.5637 ms** | **0.9835 ms** | **23.7880 ms** | **51.5612 ms** |

*\*Fuse.js index (~1.7–3.3 ms) is lazily initialized once on the first non-exact query and cached via `WeakMap` per `companies` array reference.*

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
node scripts/evaluate-search.ts    # Run 38-query relevance evaluation & comparison
node scripts/benchmark-search.ts   # Run 1,500-execution performance benchmark
```

## Known Limitations

- **Zero LLP records in dataset**: `companies.csv` contains only `Private Limited` / `Pvt Ltd` and `Limited` companies. `LLP` distinction is verified only against negative queries (`Quantum Blockchain LLP` → 0 results) and suffix stripping rules.
- **Exact-match short-circuiting vs. similar names / filtered fallback**: An exact current/former name query returns exact matches only (hiding merely similar names such as `Bluepeak Infra Private Limited` when searching `Bluepeak Infra India Limited`). If filters exclude all exact matches, `[]` is returned rather than falling back to fuzzy matches in another state/status.
- **No phonetic matching or transliteration**: Fuse.js uses Bitap edit distance, not Soundex/Metaphone.
- **No automatic legal-suffix synonym expansion in exact match**: Searching `Chandika Textiles Pvt Ltd` falls through to Fuse.js fuzzy matching rather than exact-matching `Chandika Textiles Private Limited`.
- **Search triggered on Enter**: `App.tsx` currently executes `performSearch` on Enter key press rather than debounced typing.
