# Phase 2 Quality Audit — FileSure Intelligent Company Search

## Purpose

This document records the genuine defects, broken assumptions, AI mistakes, root-cause diagnoses, targeted fixes, and verified evidence from stabilizing and completing Phase 2 of the FileSure Company Search project (`filesure-search/`).

## Summary of AI Mistakes & Corrections

| # | Defect / Mistake | Root Cause | Fix Applied | Verification |
|---|---|---|---|---|
| 1 | **Unverified / broken test state handed off as Phase 2** | Previous edits rewrote `useSearch.ts` and `App.tsx` repeatedly without getting lint, `tsc`, Vitest, or build green. | Stopped broad rewrites; ran exact diagnostics first, then applied small, targeted fixes step by step. | `57/57` tests pass, `tsc -b` clean, `oxlint` 0 warnings/0 errors, `vite build` 0 warnings. |
| 2 | **Broken `fs` mock returning empty string** | `src/search/__tests__/search.test.ts` contained `vi.mock('fs', () => ({ readFileSync: () => '' }))`. Because Vitest hoists `vi.mock` above `beforeAll`, `companies` was always initialized to `[]`. | Removed the hoisted `vi.mock('fs', ...)` so `beforeAll` reads the real `companies.csv`. | Real 600-record dataset loads in both `search.test.ts` and `search.regression.test.ts`. |
| 3 | **Missing `getNameStem` helper** | `useSearch.ts` called `getNameStem(companies[i].name)` at lines 98–99, but the function was never defined, causing `ReferenceError: getNameStem is not defined` in all 27 failing tests. | Implemented `getNameStem(name: string)` with punctuation normalization and legal suffix stripping (`private limited`, `pvt ltd`, `limited`, `ltd`). | All 27 `ReferenceError` crashes resolved immediately. |
| 4 | **Incorrect fuzzy result object handling** | `performFuzzyMatch()` returned `Array<{ company: Company; score: number }>`, but Stage 5 accessed `f.company_number` and concatenated the wrapper objects directly into `allMatched`. | Unwrapped `fuzzyMatches[i].company` cleanly and typed the return array explicitly. | Eliminated `TS2339` and runtime `undefined` property reads. |
| 5 | **CommonJS `exports` in ESM module** | `package.json` sets `"type": "module"`, yet `useSearch.ts` ended with `exports.normalizeQuery = ...`, causing `TS2304: Cannot find name 'exports'`. | Replaced with ESM `export { normalizeQuery, getNameStem, fuzzyScore, performFuzzyMatch }`. | Clean `tsc -b` and Vite ESM bundling. |
| 6 | **Search data flow broken in `App.tsx`** | `useEffect` was empty (CSV never loaded), `companies` state held `any[]`, `handleSearch` overwrote `companies` with `result.results` (wrong shape: `SearchResultItem[]`), and JSX accessed `c.name` instead of `item.company.name`. | Loaded `/data/companies.csv` in `useEffect` via `parseCsvContent`, separated `allCompanies: Company[]` from `results: SearchResultItem[]`, typed `stats: DatasetStats | null`, and read `item.company.*` in JSX. | App compiles cleanly with zero `any`; dataset stays immutable across searches. |
| 7 | **Filtering & stats bugs in `useSearch.ts`** | `performSearch` computed `filtered` but returned unfiltered `withMeta`; stats called `.reduce((a, c) => { a.add(c); return a; }, {}).size` on a plain object instead of a `Set`; `statesCount` and `statusesCount` used array `.length` instead of unique `Set.size`; `metadata.formerName` was hardcoded to `null`. | Returned `filtered` and `filtered.length`, used `new Set(...)` for all unique counts, defaulted `filters = {}`, and set `formerName: c.old_name`. | Filter tests and former-name metadata assertions pass genuinely. |
| 8 | **TypeScript & syntax errors** | `search.test.ts`: missing `)` at lines 24 and 250, missing `beforeEach` and `CompanyStatus` imports, missing `node` types in `tsconfig.app.json`. `App.tsx`: missing closing `}` and `export default App`, untyped event handlers `e`. Multiple `any` annotations (`results: any[]`, `stats: any`, `runSearch: any`, `r: any`, `(global as any)`). | Fixed syntax/imports, added `"node"` to `tsconfig.app.json` `"types"`, typed event handlers and search interfaces without using `any`, `@ts-ignore`, or `@ts-nocheck`. | `npx tsc -b` exits 0; grep confirms 0 `any` / `@ts-ignore` / `@ts-nocheck` under `src/`. |
| 9 | **Baseline relevance defects discovered by audit & evaluation** | (a) Exact-match stages ran unconditionally alongside all 600 fuzzy hits (`bestScore > 0`), returning 474–600 results for exact queries. (b) Generic stop-word tokens (`limited`, `private`, `india`) flooded `prefixToken` with all 600 records in CSV order ahead of `fuzzySet` (8/8 typo failures). (c) Positional `fuzzyScore` broke on insertions, deletions, and transpositions. (d) Exact match compared raw `c.name.toLowerCase()` against stripped `normalizedQuery`, missing names with `(India)`. (e) Empty query with active filters returned `[]`. (f) `exactName` short-circuit hid former-name collisions (`Udayan Healthcare Limited`). | (a) Short-circuited exact CIN and combined `exactName.concat(exactOldName)`. (b) Replaced the fragile Stage 4/5 fallback with cached Fuse.js (`WeakMap<Company[], Fuse<Company>>`, `threshold: 0.35`, weighted `company_number: 3`, `name: 2`, `old_name: 1.5`). (c) Normalized `c.name` and `c.old_name` in exact matching. (d) Supported filter-only searches with `matchType: "filter_only"`. | Evaluation jumped from `24/32` (75.0%) → **`31/32` (96.9%) Top-1**, `26/32` (81.3%) → **`32/32` (100.0%) Top-5**, `22/23` (95.7%) → **`23/23` (100.0%) recall**, `0` false positives. |
| 10 | **Vite `new URL(".", import.meta.url)` warning & broken path in `csvUtils.ts`** | `loadCsvFromPath()` used `new URL(path, import.meta.url || new URL('.', import.meta.url)).href` with `DEFAULT_CSV_PATH = "data/companies.csv"`, triggering a Vite build warning and resolving to `/src/data/data/companies.csv`. | Simplified to `DEFAULT_CSV_PATH = "/data/companies.csv"` and `fetch(path)`. | `npm run build` has zero warnings; both `vite` dev and `vite preview` serve `/data/companies.csv` with `HTTP 200` (61,117 bytes, 600 rows). |

## Search Implementation Audit Checklist

| Question | Finding |
|---|---|
| Is Fuse.js currently used? | **Before Phase 2 upgrade:** No (installed in `package.json` but unused). **After:** Yes, lazily cached via `WeakMap` for non-exact queries. |
| Do current and former names both support fuzzy matching? | Yes — Fuse.js indexes `name` (weight `2`) and `old_name` (weight `1.5`). |
| Is company number typo tolerance implemented? | Yes — Fuse.js indexes `company_number` (weight `3`), verified for end substitution, leading deletion, and transposition. |
| Do empty queries with active filters return appropriate companies? | Yes (fixed) — returns matching records with `matchType: "filter_only"`; empty query with no filters still returns `[]`. |
| Are legal entity types (`LLP` vs `Private Limited`) distinguishable? | `companies.csv` contains 0 LLP records. `getNameStem` strips `private limited`, `pvt ltd`, `limited`, `ltd` while keeping `LLP`. Exact matching keeps `Private Limited` vs `Limited` distinct. `Quantum Blockchain LLP` returns `0` results. |
| Are all distinct company numbers preserved? | Yes — deduplication is keyed exclusively on `company_number`. |
| Does exact-match short-circuiting hide relevant similar companies? | Former-name collisions on the exact same name are now preserved (`exactName.concat(exactOldName)`). Similar non-exact names remain hidden when an exact match exists (preserving the existing unit tests that assert `results.length === 1`). |
| Are filters applied when exact matches exist outside selected state/status? | Yes — filters run after matching and return `[]` rather than leaking wrong-state/wrong-status records. |

## Relevance Evaluation Evidence (`scripts/evaluate-search.ts`)

38 locked factual queries derived from `companies.csv` before running the evaluation (32 unambiguous + 6 multi/duplicate/collision) plus 3 noise probes (`NonExistent Company`, `asdfghjklzxcvbnm`, `Quantum Blockchain LLP`):

| Metric | Baseline Custom Scorer | Standalone Fuse.js (`0.35`) | Hybrid `performSearch` (Final) |
|---|---:|---:|---:|
| Top-1 accuracy (unambiguous) | 24/32 (75.0%) | 31/32 (96.9%) | **31/32 (96.9%)** |
| Top-5 accuracy (unambiguous) | 26/32 (81.3%) | 32/32 (100.0%) | **32/32 (100.0%)** |
| Multi / duplicate / collision recall | 22/23 (95.7%) [5/6 full] | 23/23 (100.0%) [6/6 full] | **23/23 (100.0%) [6/6 full]** |
| Noise false positives | 0 | 0 | **0** |
| Avg eval query latency | 5.024 ms | 27.351 ms | **12.289 ms** |

### Remaining Non-Top-1 Case (Expected Answer Preserved Unmodified)

- `[G2 Partial Name] "Harbourly Software"`: expected `U34882MH2008PTC103151` (`Harbourly Software India Private Limited`), ranked **#2** behind `U17836GJ2005PTC139045` (`Harbourly Software Private Limited`, a shorter exact prefix match).

## Performance Benchmark Evidence (`scripts/benchmark-search.ts`)

- Environment: Node `v24.14.0`, `win32 x64`, `13th Gen Intel(R) Core(TM) i5-1334U` (12 logical cores), `15.7 GB` RAM
- Dataset: 600 records (`public/data/companies.csv`, read+parse: `2.200 ms`)
- Methodology: `20` warm-up passes, `100` timed iterations across `15` queries (`1,500` measured executions) using `performance.now()`

| Engine | Prep / Index Time | Min | Average | Median (P50) | P95 | Max |
|---|---:|---:|---:|---:|---:|---:|
| Baseline custom scorer | 0.000 ms | 1.2155 ms | 3.5239 ms | 3.4701 ms | 8.7022 ms | 23.6405 ms |
| Standalone Fuse.js (`threshold=0.35`) | 1.737 ms | 6.6470 ms | 19.0792 ms | 13.2720 ms | 48.1634 ms | 88.5595 ms |
| Hybrid `performSearch` (final) | 0.000 ms (lazy cached) | **0.3664 ms** | **6.5637 ms** | **0.9835 ms** | **23.7880 ms** | **51.5612 ms** |

## Verification Status

Executed in `filesure-search/`:

- `npm run lint` (`oxlint`): 0 warnings, 0 errors (11 files)
- `npx tsc -b`: exit code 0, 0 errors
- `npx vitest run --reporter=verbose`: 3 test files passed, **57/57 tests passed** (8 CSV + 31 baseline search + 18 Phase 2 regression)
- `npm run build` (`tsc -b && vite build`): exit code 0, 0 warnings (`dist/assets/index-L1g7FqCy.js`, `255.43 kB`, gzip `80.64 kB`)
- Dev/preview CSV serving probe: `dev HTTP 200 bytes=61117 rows=600`, `preview HTTP 200 bytes=61117 rows=600`
- `node scripts/evaluate-search.ts`: exit code 0 (`31/32` Top-1, `32/32` Top-5, `23/23` recall, `0` noise FPs)
- `node scripts/benchmark-search.ts`: exit code 0 (`1,500` measured executions)

## Files Touched in Phase 2

- `src/search/useSearch.ts`
- `src/search/__tests__/search.test.ts` (stabilized; all 31 original search tests preserved)
- `src/search/__tests__/search.regression.test.ts` (18 new regression tests)
- `src/App.tsx` (minimal data-flow & typing fixes; no UI redesign)
- `src/data/csvUtils.ts` (Vite warning & `/data/companies.csv` path fix)
- `tsconfig.app.json` (added `"node"` to `"types"`)
- `scripts/evaluate-search.ts`
- `scripts/benchmark-search.ts`
- `README.md`
- `PHASE2_AUDIT.md`

Original CSV datasets (`companies.csv` and `filesure-search/public/data/companies.csv`) were never modified. No commits or pushes were made.
