# FileSure Company Search

![React](https://img.shields.io/badge/React-19.3.1-142B40?style=flat-square&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-7.1-142B40?style=flat-square&logo=typescript&logoColor=3178C6)
![Vite](https://img.shields.io/badge/Vite-8.4.5-142B40?style=flat-square&logo=vite&logoColor=646CFF)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4.3.5-176D64?style=flat-square&logo=tailwindcss&logoColor=FFFFFF)
![Fuse.js](https://img.shields.io/badge/Fuse.js-7.5.0-176D64?style=flat-square)
![Vitest](https://img.shields.io/badge/Tests-87%20passing-176D64?style=flat-square&logo=vitest&logoColor=FFFFFF)

A client-side company research workspace built for the **FileSure Internship Assignment**. It enables instant, typo-tolerant lookup across **600 fictional Indian company records** by registered name, former name (`old_name`), or 21-character Corporate Identification Number (`company_number` / CIN), with state/status filtering, duplicate differentiation, live dataset analytics, and side-by-side comparison of up to three companies.

**Live Demo:** [https://filesure-company-search-theta.vercel.app/](https://filesure-company-search-theta.vercel.app/)

> **Disclaimer:** This is an independent demonstration prototype with no government affiliation. All 600 records in `companies.csv` are synthetic sample data.

---

## Table of Contents

- [Problem Statement & Solution](#problem-statement--solution)
- [Key Features](#key-features)
- [Application Screenshots](#application-screenshots)
- [Technology Stack](#technology-stack)
- [Search Architecture & Ranking Strategy](#search-architecture--ranking-strategy)
- [Search Examples (Verified Dataset Records)](#search-examples-verified-dataset-records)
- [Dataset Overview](#dataset-overview)
- [Testing & Performance](#testing--performance)
- [Local Installation & Setup](#local-installation--setup)
- [Project Folder Structure](#project-folder-structure)
- [Design Decisions](#design-decisions)
- [AI-Assisted Development Process](#ai-assisted-development-process)
- [AI Conversation Exports](#ai-conversation-exports)
- [Deployment Information](#deployment-information)
- [Known Limitations & Future Improvements](#known-limitations--future-improvements)
- [Developer](#developer)

---

## Problem Statement & Solution

**Problem:** Real-world corporate registries contain companies that share identical registered names across states, renamed entities whose previous names still circulate, punctuation variations (such as `(India)`), and frequent user typos in both company names and 21-character CINs. Naive substring matching fails on misspellings, drops former-name collisions, and can hide distinct legal entities sharing the same name.

**Solution:** FileSure Company Search runs a deterministic + fuzzy hybrid search engine completely in the browser with no backend, database, or paid APIs required:

- Every record is uniquely keyed and deduplicated by `company_number` — duplicate registered names are never collapsed.
- Exact CIN, exact current name, and exact former name matches are resolved deterministically before fuzzy ranking.
- Punctuation-normalized exact matching checks **both** current `name` and former `old_name` and preserves collisions across both.
- Weighted Bitap fuzzy matching via **Fuse.js** (lazily cached via `WeakMap`) handles insertions, deletions, transpositions, partial names, former-name typos, and CIN typos with zero false positives on tested noise queries.

---

## Key Features

- **Intelligent hybrid and fuzzy search:** Deterministic exact matching paired with weighted Fuse.js (`company_number`, `name`, and `old_name`).
- **Current and former company name search:** Matches both current registered names and historical `old_name` values, preserving collisions when a former name matches another record's current name.
- **CIN search:** Case-insensitive exact 21-character `company_number` lookup plus partial prefix and single-character typo support.
- **Typo tolerance:** Handles single-character deletions, insertions, substitutions, and transpositions across current names, former names, and CINs.
- **State and status filters:** Combined AND filtering with filter-only search support (empty query + active filters) and individually removable active filter chips.
- **Duplicate company differentiation:** Clear plain-language summaries (e.g., `"5 companies share this registered name."`), per-card `Duplicate name · i of N` badges, and distinct CIN, state, status, incorporation date, and paid-up capital fields.
- **Side-by-side comparison of up to three companies:** Optional sticky comparison tray, cross-search selection persistence, duplicate-CIN prevention, accessible focus-trapped modal dialog (`Tab`/`Shift+Tab`, `Escape`, backdrop click, focus restoration), desktop comparison table, and mobile stacked cards.
- **Responsive card-based interface:** Institutional navy (`#142B40`) and muted teal (`#176D64`) research workspace with a persistent desktop sidebar (`Company Search`, `Dataset Overview`, `Compare Companies`, compact live stats), accessible mobile navigation drawer, and responsive `CompanyCard` grid (`1` col mobile, `2` cols tablet/small laptop, `3` cols desktop `>= 1280px`).
- **Helpful empty and no-result states:** Actionable recovery options for empty states, no-result queries (`Remove filters`, `Clear search & filters`, `Try example query`), over-length queries (`> 100` chars with shorten/clear guidance), and CSV load errors, plus honest copy-CIN success and failure feedback.

---

## Application Screenshots

Desktop and mobile screenshot images are not currently committed to this repository. To inspect the rendered application, visit the live deployment:

- **Live App:** [https://filesure-company-search-theta.vercel.app/](https://filesure-company-search-theta.vercel.app/)

---

## Technology Stack

| Layer | Technology | Version |
|---|---|---|
| UI Framework | React | `19.3.1` |
| Language | TypeScript | `~7.1.2` |
| Build Tool | Vite | `8.4.5` |
| Styling | Tailwind CSS (`@tailwindcss/vite`) | `4.3.5` |
| Fuzzy Search | Fuse.js | `7.5.0` |
| Icons | Lucide React | `1.96.0` |
| Testing | Vitest (`jsdom`) | `5.1.2` |
| Linting | Oxlint | `1.98.0` |

---

## Search Architecture & Ranking Strategy

The search engine lives in [`src/search/useSearch.ts`](./src/search/useSearch.ts) and exposes `performSearch(companies, rawQuery, filters)`.

### Execution Pipeline

1. **Empty / whitespace query:** Returns `[]` when no filters are active, or returns all matching records (`matchType: "filter_only"`) when `state` and/or `status` filters are set.
2. **Oversized query guard (`> 100` characters):** Returns `[]` and triggers inline warning and shorten/clear guidance in the UI.
3. **Stage 1 — Exact `company_number` (CIN):** Case-insensitive exact match. Short-circuits immediately when matched so unrelated approximate results cannot pollute an exact CIN lookup.
4. **Stages 2 & 3 — Exact current `name` and exact former `old_name`:** Uses `normalizeQuery()` to lowercase, collapse whitespace, and strip punctuation (e.g., `(India)`). When either matches, **both** current and former exact matches are combined so name collisions are never hidden.
5. **Single-character query:** Performs token-prefix matching on `name` to prevent noisy single-letter fuzzy matches.
6. **Stage 4 — Weighted fuzzy search (Fuse.js):** Lazily builds and caches one `Fuse<Company>` index per `companies` array reference via `WeakMap`:
   - `company_number`: weight `3.0`
   - `name`: weight `2.0`
   - `old_name`: weight `1.5`
   - Options: `threshold: 0.35`, `ignoreLocation: true`, `includeScore: true`, `minMatchCharLength: 2`
7. **Deduplication, filtering & stats:** Deduplicates strictly by `company_number`, applies AND logic for `filters.state` and `filters.status`, and computes `DatasetStats` on the filtered result set.

### Presentation & Explanation Layer

[`src/utils/resultPresentation.ts`](./src/utils/resultPresentation.ts) converts raw search metadata into plain-language explanations, formats paid-up capital in Indian currency (`Intl.NumberFormat('en-IN')`), displays a subtle **Best match** indicator only for the highest-ranked approximate result in multi-result searches (never when multiple exact matches exist), and highlights meaningful query terms while skipping generic legal suffixes (`Private`, `Limited`, `Pvt`, `Ltd`, `LLP`).

---

## Search Examples (Verified Dataset Records)

| Query Type | Example Query | Expected Record(s) in `companies.csv` |
|---|---|---|
| Exact CIN | `U63241UP2023PTC100000` | `Chandika Textiles Private Limited` (Uttar Pradesh, Strike Off, ₹1,42,00,000) |
| Exact Name | `Bluepeak Infra India Limited` | `U26441RJ1988PLC100137` (Rajasthan, Active, ₹15,00,000) |
| Former Name | `Everline Foods Pvt Ltd` | `Quillon Agro India Private Limited` — `U91543WB1991PTC100411` (West Bengal, Active, ₹4,74,00,000) |
| Punctuation in Name | `Girnar Infra (India) Limited` | `U75355DL2019PLC103562` (Delhi, Active, ₹3,42,00,000) |
| Duplicate Name | `Manthan Logistics Private Limited` | **5** distinct records differentiated by CIN, state, date, status, and capital |
| Former/Current Name Collision | `Udayan Healthcare Limited` | **2** current matches (`U42279DL2015PLC104384`, `U36867UP2001PLC136990`) + **1** former-name match (`U86586MH2014PLC102740`) |
| Misspelled Query (Typo) | `Bluekpeak Infra India Limited` | `Bluepeak Infra India Limited` (`U26441RJ1988PLC100137`) |
| Noise / Nonexistent Entity | `Quantum Blockchain LLP` | `0` results (no fabricated matches) |

---

## Dataset Overview

The dataset is stored at [`companies.csv`](./companies.csv) and copied byte-for-byte identically to [`public/data/companies.csv`](./public/data/companies.csv) for static Vite serving (verified SHA-256: `fad7d590ec092e0fd3c67a2cd499b39f7e7a84906cfc5357fde6277b1a572e09`, `61,117` bytes).

| Metric | Verified Count |
|---|---:|
| Total records | 600 |
| Unique `company_number` (CIN) values | 600 |
| Unique registered company names | 424 |
| Duplicate name groups (≥ 2 records) | 132 |
| Records with `old_name` | 90 |
| Records without `old_name` | 510 |
| States / Union Territories | 10 (`Delhi`, `Gujarat`, `Karnataka`, `Kerala`, `Maharashtra`, `Rajasthan`, `Tamil Nadu`, `Telangana`, `Uttar Pradesh`, `West Bengal`) |
| Company statuses | 4 (`Active`, `Amalgamated`, `Strike Off`, `Under Liquidation`) |
| `old_name` colliding with another record's current `name` | 30 |

---

## Testing & Performance

### Automated Verification

All checks run directly from the repository root:

| Check | Command | Verified Result |
|---|---|---|
| Automated tests | `npx vitest run` | **87 passed / 87 total** (6 test files, `9.36s`) |
| Linting | `npm run lint` (`oxlint`) | **0 warnings, 0 errors** (21 files) |
| Type checking | `npx tsc -b` | **0 errors** |
| Production build | `npm run build` | **Succeeded** (`index.html` `0.75 kB`, CSS `33.65 kB`, JS `309.56 kB`, 0 warnings) |

Test suite breakdown:

- `src/data/__tests__/csvUtils.test.ts` — 8 CSV parsing and statistics tests
- `src/search/__tests__/search.test.ts` — 31 baseline search engine tests
- `src/search/__tests__/search.regression.test.ts` — 18 regression tests (filter-only queries, misspelled current/former names, CIN typos, punctuation, duplicates, collisions, entity distinction)
- `src/utils/__tests__/resultPresentation.test.ts` — 15 presentation, duplicate summary, INR/date formatting, and legal-suffix highlighting tests
- `src/components/__tests__/App.interaction.test.tsx` — 9 React DOM tests (homepage, examples, Enter submit, duplicate messages, filter chips, long-query recovery, no-result recovery, copy CIN success/failure, comparison max-3 cap + focus trap + `Escape` + focus restoration, fetch error state)
- `src/components/__tests__/Workspace.phase6.test.tsx` — 6 workspace navigation, responsive card-grid, legal-suffix highlighting, sidebar non-truncation, and mobile drawer tests

### Search Relevance Evaluation (`node scripts/evaluate-search.ts`)

Evaluated against **38 locked factual queries** derived directly from `companies.csv` (32 unambiguous + 6 multi/duplicate/collision) plus **3 noise probes**:

| Engine | Top-1 (Unambiguous) | Top-5 (Unambiguous) | Multi / Duplicate Recall | Noise False Positives |
|---|---:|---:|---:|---:|
| Baseline custom positional scorer | 24/32 (75.0%) | 26/32 (81.3%) | 22/23 (95.7%) | 0 |
| Standalone Fuse.js (`threshold=0.35`) | 31/32 (96.9%) | 32/32 (100.0%) | 23/23 (100.0%) | 0 |
| **Hybrid `performSearch` (selected)** | **31/32 (96.9%)** | **32/32 (100.0%)** | **23/23 (100.0%)** | **0** |

The single non-Top-1 case (`"Harbourly Software"`) returned `Harbourly Software Private Limited` (`U17836GJ2005PTC139045`, shorter exact prefix) at #1 and the locked expected record `Harbourly Software India Private Limited` (`U34882MH2008PTC103151`) at #2.

### Performance Benchmark (`node scripts/benchmark-search.ts`)

600 records, 20 warm-up passes + 100 iterations × 15 queries (**1,500 measured executions**, `performance.now()`, Node `v24.14.0`, `win32 x64`, `13th Gen Intel(R) Core(TM) i5-1334U`, `15.7 GB` RAM):

| Engine | Context | Median (P50) | Average | P95 | Max |
|---|---|---:|---:|---:|---:|
| Hybrid `performSearch` | Unloaded (Phase 2) | **0.9835 ms** | **6.5637 ms** | **23.7880 ms** | 51.5612 ms |
| Hybrid `performSearch` | Concurrent load (Phase 5) | 2.1007 ms | 21.4266 ms | 77.9226 ms | 126.4476 ms |
| Standalone Fuse.js (`0.35`) | Unloaded (Phase 2) | 13.2720 ms | 19.0792 ms | 48.1634 ms | 88.5595 ms |

### Automated vs. Manual Visual Testing

- **Automated testing (completed):** Logic, relevance, performance, linting, strict TypeScript compilation, production bundling, production preview HTTP serving (`HTTP 200` for `index.html` and `/data/companies.csv`), and jsdom React interaction tests (including modal focus trapping and restoration) all pass.
- **Automated browser screenshot capture (not run):** Chrome DevTools remote debugging (`DevToolsActivePort`) was unavailable in the development agent environment during Phases 3–6, so visual checks were not claimed by automated scripts. Breakpoint review (`320px`, `375px`, `390px`, `768px`, `1024px`, `1440px`) and real-browser clipboard verification remain manual QA checks against the live Vercel deployment.

---

## Local Installation & Setup

### Prerequisites

- Node.js 20+ (tested with Node `v24.14.0`)
- npm

### Steps

```bash
git clone https://github.com/miteshlohar2005/FileSure-Company-Search.git
cd FileSure-Company-Search
npm install
npm run dev
```

*(For reproducible CI installs from `package-lock.json`, use `npm ci`.)*

Open the local URL printed by Vite (typically `http://localhost:5173`).

### Additional Commands

```bash
npm run lint                       # Run Oxlint
npx tsc -b                         # TypeScript project build check
npx vitest run                     # Run all 87 automated tests
npm run build                      # Type-check and build production bundle to dist/
npm run preview                    # Preview the production dist/ build
node scripts/evaluate-search.ts    # Run 38-query relevance evaluation
node scripts/benchmark-search.ts   # Run 1,500-execution latency benchmark
```

---

## Project Folder Structure

```text
FileSure-Company-Search/
├── README.md                                  # Root-level documentation (this file)
├── companies.csv                              # Original 600-record dataset
├── index.html                                 # Title, meta description, theme color, favicon
├── package.json
├── package-lock.json
├── vite.config.ts
├── tsconfig.json
├── tsconfig.app.json
├── tsconfig.node.json
├── .oxlintrc.json
├── .gitignore
├── public/
│   ├── favicon.svg                            # Original FileSure navy+teal SVG icon
│   └── data/companies.csv                     # Byte-identical copy served by Vite
├── scripts/
│   ├── evaluate-search.ts                     # Relevance evaluation & Fuse.js comparison
│   └── benchmark-search.ts                    # performance.now() latency benchmark
├── src/
│   ├── components/
│   │   ├── Header.tsx                         # Compact dark-navy workspace top bar
│   │   ├── Sidebar.tsx                        # Desktop sidebar + mobile navigation drawer
│   │   ├── SearchBar.tsx                      # Search input, filters, reset, length hint
│   │   ├── CompanyCard.tsx                    # Card result view (single presentation)
│   │   ├── DatasetOverview.tsx                # Interactive status/state/duplicate analytics
│   │   ├── ComparisonPanel.tsx                # Sticky tray + focus-trapped comparison modal
│   │   └── __tests__/
│   │       ├── App.interaction.test.tsx       # 9 UI & comparison accessibility tests
│   │       └── Workspace.phase6.test.tsx      # 6 card-grid, highlighting & nav tests
│   ├── data/
│   │   ├── csvUtils.ts                        # CSV parsing & dataset stats computation
│   │   └── __tests__/csvUtils.test.ts         # 8 CSV unit tests
│   ├── search/
│   │   ├── useSearch.ts                       # Hybrid exact + cached Fuse.js engine
│   │   └── __tests__/
│   │       ├── search.test.ts                 # 31 baseline search tests
│   │       └── search.regression.test.ts      # 18 Phase 2 regression tests
│   ├── utils/
│   │   ├── resultPresentation.ts              # Explanations, highlighting, duplicates, formatting
│   │   └── __tests__/resultPresentation.test.ts # 15 presentation tests
│   ├── types/company.ts
│   ├── index.css                              # Tailwind CSS v4 @theme tokens & reduced motion
│   └── App.tsx
├── docs/                                      # Phase-wise audit reports & polish notes
│   ├── PHASE1_AUDIT.md
│   ├── PHASE2_AUDIT.md
│   ├── PHASE3_AUDIT.md
│   ├── PHASE4_AUDIT.md
│   ├── PHASE5_AUDIT.md
│   ├── PHASE6_UI_REFINEMENT.md
│   └── FINAL_UI_POLISH.md
└── ai-chats/                                  # Exported AI-assisted development logs
    ├── phase-1-setup.md
    ├── phase-2-search-engine.md
    ├── phase-3-ui-development.md
    ├── phase-4-comparison.md
    ├── phase-5-testing.md
    └── deployment-and-error-fixes.md
```

---

## Design Decisions

- **Hybrid exact + cached Fuse.js over pure fuzzy search:** Short-circuiting exact CIN, exact current name, and exact former name matches achieves the same accuracy as standalone Fuse.js (`96.9%` Top-1, `100.0%` Top-5) while keeping median query latency under `1 ms` (unloaded) instead of `13.27 ms`.
- **Single card-based presentation for search results:** An earlier desktop table view was removed in the final polish pass to keep search results consistent and scannable across devices, while retaining the side-by-side comparison `<table>` inside `ComparisonPanel`.
- **Institutional research workspace aesthetic:** Replaced a generic centered landing-page layout with a compact navy (`#142B40`) top bar, muted teal (`#176D64`) primary actions, `#F5F6F8` canvas, `#DCE1E6` borders, `4–8px` radii, monospace CINs, and tabular INR currency values. WCAG 2.1 contrast was checked mathematically, adding `#566470` for secondary text on `#F5F6F8` (`5.62:1` vs. `#657480` at `4.45:1`).
- **Legal-suffix-aware highlighting:** Highlights meaningful name tokens while skipping generic suffixes (`Private`, `Limited`, `Pvt`, `Ltd`, `LLP`) unless the query itself consists only of a suffix.
- **Zero-backend static architecture:** Fits free static hosting on Vercel with zero external runtime dependencies or API costs.

---

## AI-Assisted Development Process

This project was developed iteratively across structured phases (setup, search engine, UI, comparison, QA, redesign, and final polish) with AI assistance, strict automated checks, and manual review. Key genuine mistakes identified and corrected along the way include:

1. **Tailwind CSS v4 vs. v3 directive mismatch (Phase 3):** Although `package.json` installed `tailwindcss` `^4.3.5` and `@tailwindcss/vite` `^4.3.5`, `src/index.css` initially contained Tailwind v3 directives (`@tailwind base; @tailwind components; @tailwind utilities;`). Tailwind v4 ignores those directives, so the compiled stylesheet (`dist/assets/index-XuNz6pOt.css`, only `6,208 bytes`) shipped with **no Preflight reset and no spacing, color, radius, typography, or breakpoint tokens** — making the app render like unstyled serif HTML with overlapping icons. It was identified by inspecting the generated CSS artifact directly and fixed by replacing the v3 directives with `@import "tailwindcss";` and explicit `@theme` design tokens, expanding the compiled CSS to `26.58 kB` (`33.65 kB` after workspace redesign).
2. **Broken Vitest `fs` mock & search crashes (Phase 2):** A hoisted `vi.mock('fs', () => ({ readFileSync: () => '' }))` emptied test fixtures, alongside a missing `getNameStem()` helper, unwrapped Fuse/fuzzy result objects, CommonJS `exports.*` in an ESM module, and `prefixToken` matching generic stop-words (`limited`, `private`, `india`). All were diagnosed from real error stacks and resolved incrementally.
3. **Evaluation-driven presentation fixes (Phases 4–5):** New unit tests caught single-character CIN substitution and former-name overlap attribution bugs in `getFriendlyExplanation()`. Accessibility review also added focus trapping, focus restoration, backdrop closing, and semantic status icons to `ComparisonPanel`.
4. **Sidebar truncation & table cleanup (Final polish):** Widened the sidebar slightly (`w-56` → `w-60`) with `whitespace-nowrap` so `"Compare Companies"` never truncates beside its counter, and removed the unused search-results `CompanyTable` component.

Detailed phase-by-phase notes are preserved in [`docs/PHASE1_AUDIT.md`](./docs/PHASE1_AUDIT.md) through [`docs/FINAL_UI_POLISH.md`](./docs/FINAL_UI_POLISH.md).

---

## AI Conversation Exports

Original AI development chat exports are preserved in the [`./ai-chats/`](./ai-chats/) folder:

- [`ai-chats/phase-1-setup.md`](./ai-chats/phase-1-setup.md)
- [`ai-chats/phase-2-search-engine.md`](./ai-chats/phase-2-search-engine.md)
- [`ai-chats/phase-3-ui-development.md`](./ai-chats/phase-3-ui-development.md)
- [`ai-chats/phase-4-comparison.md`](./ai-chats/phase-4-comparison.md)
- [`ai-chats/phase-5-testing.md`](./ai-chats/phase-5-testing.md)
- [`ai-chats/deployment-and-error-fixes.md`](./ai-chats/deployment-and-error-fixes.md)

---

## Deployment Information

Deployed on **Vercel** as a static Vite application:

| Setting | Value |
|---|---|
| Live URL | [https://filesure-company-search-theta.vercel.app/](https://filesure-company-search-theta.vercel.app/) |
| Framework Preset | `Vite` |
| Root Directory | *(empty / repository root `.`)* |
| Install Command | `npm ci` |
| Build Command | `npm run build` |
| Output Directory | `dist` |
| Environment Variables | None required |

> **Important:** After pushing this flattened structure, update the Vercel project's **Root Directory** setting from `filesure-search` to empty (`.`), otherwise Vercel will fail looking for the removed nested folder.

---

## Known Limitations & Future Improvements

### Current Limitations
- **Zero LLP records in dataset:** `companies.csv` contains only `Private Limited` / `Pvt Ltd` and `Limited` records.
- **Exact-match short-circuiting:** Identical current/former name collisions are preserved, but non-exact similar names are hidden when an exact match exists.
- **No phonetic matching:** Fuse.js uses Bitap edit distance rather than Soundex/Metaphone.
- **Unused starter dependencies/assets:** `papaparse` / `@types/papaparse` remain in `package.json`, and `public/icons.svg` and `src/assets/*` remain unused on disk from initial Vite scaffolding.
- **Pending manual screenshot capture:** No committed screenshots exist yet; visual QA across `320px–1440px` was not automated due to unavailable Chrome remote debugging in the agent environment.

### Future Improvements
- Add real desktop and mobile screenshots captured from the deployed application.
- Add phonetic matching (e.g., Double Metaphone) as an optional fallback for Indian name spelling variants.
- Support debounced live search alongside Enter/button submission.
- Add virtualized rendering or pagination if scaling beyond a few thousand records (moving the index into a Web Worker or server-side search API for large registries).
- Remove unused starter dependencies (`papaparse`) and unused Vite template assets.

---

## Developer

**Mitesh Ramesh Lohar**

- Live Project: [https://filesure-company-search-theta.vercel.app/](https://filesure-company-search-theta.vercel.app/)
- Phase Audit Reports: [`./docs/`](./docs/) ([Phase 1](./docs/PHASE1_AUDIT.md) · [Phase 2](./docs/PHASE2_AUDIT.md) · [Phase 3](./docs/PHASE3_AUDIT.md) · [Phase 4](./docs/PHASE4_AUDIT.md) · [Phase 5](./docs/PHASE5_AUDIT.md) · [Phase 6](./docs/PHASE6_UI_REFINEMENT.md) · [Final Polish](./docs/FINAL_UI_POLISH.md))
