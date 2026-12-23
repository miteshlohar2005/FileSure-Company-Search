# FileSure – Intelligent Company Search

A client-side React + TypeScript application for searching 600 fictional Indian company records by registered company name, former name (`old_name`), or Corporate Identification Number (`company_number` / CIN), with state/status filtering and optional side-by-side company comparison.

All processing runs locally in the browser with no backend, database, authentication, or external API dependencies. Compatible with free static hosting (including Vercel).

## Features

- **Enterprise search interface** built with React 19, TypeScript, and **Tailwind CSS v4** (`@import "tailwindcss";` + `@theme` design tokens).
- **Color palette & typography**: Primary navy (`#142B4D`), primary blue (`#2563EB`), canvas (`#F8FAFC`), white cards (`#FFFFFF`), dark text (`#0F172A`), muted text (`#64748B`), borders (`#E2E8F0`), system sans-serif + monospace CIN typography.
- **Homepage overview**: Original FileSure brand header with `Demo Dataset` badge, concise hero, aligned search bar with blue Search button, dynamic state/status filters, clickable real-dataset example queries, icon-backed dataset statistics (`computeStats`), search guidance cards, and fictional-dataset disclaimer footer.
- **Search result UX (Phase 4)**:
  - Subtle **Best match** indicator on the highest-ranked approximate (`fuzzy_name` / `prefix_token`) result only when multiple results exist and there are not multiple exact matches.
  - Plain-language match explanations (distinguishing exact CIN, exact name, former name, prefix, filter-only, close CIN typo, close former name, and similar current name).
  - Case-preserving highlighting of matched query substrings/tokens inside current and former names.
  - Clear, dynamically calculated duplicate summaries (e.g., `"5 companies share this registered name."`).
  - Centered single-result layout (`max-w-lg`) so a single card never stretches excessively.
  - Individually removable active filter chips (`State: … ×`, `Status: … ×`).
  - Character-limit warning and recovery guidance for queries exceeding 100 characters.
  - Accessible copy-CIN feedback (`Copied` / `Failed` announced via `aria-live="polite"`).
  - Screen-reader live result announcements and `prefers-reduced-motion` support.
- **Optional company comparison (up to 3 records)**:
  - Select up to three companies from search results via each card's `Compare` button.
  - Sticky bottom comparison tray with remove and clear actions.
  - Responsive comparison dialog: side-by-side table on `md+` viewports and stacked cards on narrow mobile screens (`320px+`), comparing registered name, CIN, former name, state, incorporation date, status, and paid-up capital (INR).
- **Hybrid search engine (Phase 2 preserved untouched)**: Exact CIN, punctuation-normalized exact current and former name (preserving collisions), filter-only empty queries, and lazily cached Fuse.js Bitap fuzzy matching.

## Dataset

Source file: `public/data/companies.csv` (preserved unmodified from the root `companies.csv`). **All records are fictional sample data for demonstration purposes.**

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

## Project Structure

```text
src/
├── components/
│   ├── Header.tsx                        # Branded sticky header + "Demo Dataset" badge
│   ├── SearchBar.tsx                     # Search input, length warning, Search button, filters
│   ├── CompanyCard.tsx                   # Result card with highlights, copy CIN, compare toggle
│   └── ComparisonPanel.tsx               # Comparison tray + accessible responsive dialog
├── utils/
│   ├── resultPresentation.ts             # Best-match, explanations, highlighting, duplicates, INR/date formatting
│   └── __tests__/resultPresentation.test.ts  # 14 Phase 4 UX helper regression tests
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
├── index.css                             # Tailwind CSS v4 + @theme + reduced-motion rule
└── App.tsx                               # Main application state, live announcements, layout

public/
├── favicon.svg                           # Original FileSure favicon
└── data/companies.csv                    # 600-record fictional sample dataset

scripts/
├── evaluate-search.ts                    # 38-query relevance evaluation & algorithm comparison
└── benchmark-search.ts                   # performance.now() latency benchmark on all 600 records
```

## Search Accuracy & Performance (Phase 2 Verified)

- **Relevance (`scripts/evaluate-search.ts`, 38 locked factual queries + 3 noise probes)**:
  - Hybrid `performSearch`: **31/32 (96.9%) Top-1**, **32/32 (100.0%) Top-5**, **23/23 (100.0%) multi/duplicate recall**, **0 noise false positives**.
- **Performance (`scripts/benchmark-search.ts`, 600 records, 1,500 measured executions)**:
  - Min `0.3664 ms`, Average `6.5637 ms`, Median `0.9835 ms`, P95 `23.7880 ms`, Max `51.5612 ms`.

## Development & Testing Commands

Run all commands from `filesure-search/`:

```bash
npm install                        # Install dependencies
npm run dev                        # Start Vite dev server
npm run lint                       # Run oxlint (0 warnings, 0 errors)
npx tsc -b                         # TypeScript project build check
npx vitest run --reporter=verbose  # Run all 71 unit & regression tests
npm run build                      # TypeScript check + Vite production build
npm run preview                    # Preview production dist/ build
node scripts/evaluate-search.ts    # Run 38-query relevance evaluation
node scripts/benchmark-search.ts   # Run 1,500-execution performance benchmark
```

## Audits

- [PHASE1_AUDIT.md](./PHASE1_AUDIT.md)
- [PHASE2_AUDIT.md](./PHASE2_AUDIT.md)
- [PHASE3_AUDIT.md](./PHASE3_AUDIT.md)
- [PHASE4_AUDIT.md](./PHASE4_AUDIT.md)

## Known Limitations

- **Zero LLP records in dataset**: `companies.csv` contains only `Private Limited` / `Pvt Ltd` and `Limited` companies.
- **Exact-match short-circuiting**: Exact current/former name queries preserve collisions on the exact same name, but hide merely similar names.
- **Automated browser visual check blocked**: Chrome remote debugging (`DevToolsActivePort`) is not active in this environment; see [PHASE4_AUDIT.md](./PHASE4_AUDIT.md).
