# Phase 6 UI Refinement — Enterprise Company Research Workspace

## Overview

Phase 6 redesigns the FileSure Company Search interface from a centered SaaS-style landing page into a compact, institutional **Company Research Workspace** inspired by legal research and financial terminal workflows — while keeping the Phase 2 hybrid search engine (`src/search/useSearch.ts`), both `companies.csv` files, comparison accessibility mechanics, Vercel settings, and all **80 existing automated tests** preserved alongside **6 new Phase 6 interaction tests (86/86 passing)**.

## Design Decisions & Visual Identity

### Palette (WCAG 2.1 AA Verified)
| Token | Value | Purpose | Contrast Verification |
|---|---|---|---|
| `--color-navy` | `#142B40` | Top navigation bar, primary ink, active toggle | `14.49:1` on `#FFFFFF`, `13.40:1` on `#F5F6F8` |
| `--color-teal` | `#176D64` | Primary action button, active nav accent, focus ring | `6.16:1` white on teal, `5.65:1` on `#EEF7F6` |
| `--color-canvas` | `#F5F6F8` | Workspace background | — |
| `--color-surface` | `#FFFFFF` | Tables, toolbar, cards, sidebar | — |
| `--color-ink-muted` | `#657480` | Secondary text on white surfaces | `4.81:1` on `#FFFFFF` |
| `--color-ink-subtle` | `#566470` | Secondary text on `#F5F6F8` canvas *(added after math check showed `#657480` on `#F5F6F8` is `4.45:1`)* | `5.62:1` on `#F5F6F8` |
| `--color-line` | `#DCE1E6` | Hairline borders & table dividers | — |

### What Was Removed vs. Introduced
- **Removed**: oversized centered hero heading, marketing-style feature cards, pill-shaped badge soup, excessive whitespace, oversized `rounded-2xl` containers, glassmorphic chrome.
- **Introduced**:
  - Compact `48px` dark navy (`#142B40`) top bar with original geometric FileSure mark, divider, subtitle, mobile drawer button (`lg:hidden`), and rectangular `Demo Dataset` tag.
  - Persistent desktop sidebar (`w-56`, sticky below top bar) + accessible slide-over mobile navigation drawer (`Escape` + backdrop close).
  - Three working navigation actions (zero dummy links):
    1. **Company Search** — focuses the directory search field.
    2. **Dataset Overview** — live interactive breakdown (`Status Distribution`, `Most Frequent Duplicate Names`, `Records by State / Union Territory`) where clicking any row filters or searches the directory directly.
    3. **Compare Companies (`n/3`)** — opens the comparison dialog when companies are selected, or navigates to Search with a dismissible guidance banner when `0` are selected.
  - Compact live **Registry Summary** table anchored in the sidebar.
  - Left-aligned **`Company Directory`** heading with concise horizontal search/filter/reset toolbar and compact rectangular example query strip.
  - Dual result layouts with working **`Table` / `Cards` segmented toggle**:
    - **Table view (desktop default, `>= 768px`)**: compact rows displaying expand chevron (full match reason + ISO registration date + formatted capital), company name (highlighted), former name (highlighted), match tag, `Best match` (only on multi-result approximate matches), `Duplicate name · i of N`, monospace CIN with inline copy feedback, state, rectangular status tag with semantic icon, incorporation date, right-aligned tabular INR capital, and `Compare` toggle.
    - **Card view (mobile default, `< 768px`)**: compact `rounded-md` cards with full feature parity.
  - Restyled `ComparisonPanel` and sticky `ComparisonBar` preserving focus move, `Tab`/`Shift+Tab` trap over visible focusable elements, `Escape` closing, backdrop click, focus restoration, mobile stacked cards, remove, and clear-all controls.

## Files Added / Changed

- **Added**:
  - `src/components/Sidebar.tsx` — persistent desktop sidebar + mobile navigation drawer
  - `src/components/CompanyTable.tsx` — compact desktop table with expandable row details
  - `src/components/DatasetOverview.tsx` — live interactive breakdown view
  - `src/components/__tests__/Workspace.phase6.test.tsx` — 6 new Phase 6 interaction tests
  - `PHASE6_UI_REFINEMENT.md` — this document
- **Updated**:
  - `src/index.css` — Tailwind CSS v4 `@theme` updated to `#142B40` / `#176D64` / `#F5F6F8` / `#DCE1E6` + `#566470` canvas-muted token + reduced-motion rule
  - `public/favicon.svg` & `index.html` — original FileSure ledger+lens icon with teal accent, `theme-color: #142B40`
  - `src/components/Header.tsx` — compact dark-navy workspace top bar + mobile menu trigger
  - `src/components/SearchBar.tsx` — compact single-row toolbar on `md+` with teal Search button & reset
  - `src/components/CompanyCard.tsx` — refined `4–8px` card styling aligned with workspace palette
  - `src/components/ComparisonPanel.tsx` — aligned to `#142B40` / `#176D64` / `#DCE1E6` palette (all focus-trap behavior preserved)
  - `src/App.tsx` — workspace shell, section routing, responsive `Table`/`Cards` toggle, `Company Directory` heading
  - `src/components/__tests__/App.interaction.test.tsx` — single DOM selector updated from `'article'` to `'tbody tr, article'` (keeping `expect(rows.length).toBe(5)` unchanged) because desktop now defaults to semantic `<table>`
  - `README.md` — updated to reflect the Phase 6 workspace

- **Untouched (strictly preserved)**:
  - `src/search/useSearch.ts`, `src/data/csvUtils.ts`
  - `companies.csv`, `public/data/companies.csv` (SHA-256 identical)
  - `src/data/__tests__/csvUtils.test.ts` (8 tests)
  - `src/search/__tests__/search.test.ts` (31 tests)
  - `src/search/__tests__/search.regression.test.ts` (18 tests)
  - `src/utils/__tests__/resultPresentation.test.ts` (14 tests)
  - `PHASE1_AUDIT.md` … `PHASE5_AUDIT.md`, `scripts/*`, `package.json`, `vite.config.ts`

## New Phase 6 Tests (`Workspace.phase6.test.tsx`)

1. Renders `Company Directory` heading and defaults to `Table` view on desktop, with working `Table` / `Cards` toggle (`aria-pressed`).
2. Defaults to `Cards` view on mobile (`matchMedia` `< 768px`).
3. Expands and collapses table row details (`aria-expanded`, reveals `Match reason:` and ISO date).
4. Navigates to `Dataset Overview`, renders live distribution tables, and clicks `Maharashtra` to filter `Company Directory`.
5. `Compare Companies` sidebar action shows a helpful notice when empty and opens the comparison dialog when a company is selected.
6. Mobile navigation drawer opens via menu button and closes via `Escape`.

## Verification Outputs (`filesure-search/`)

- **`npm run lint`** (exit code 0): `Found 0 warnings and 0 errors.` (`22` files, `209ms`)
- **`npx tsc -b`** (exit code 0): no errors
- **`npx vitest run`** (exit code 0): **`Test Files 6 passed (6) | Tests 86 passed (86)`** (`15.08s`)
- **`npm run build`** (exit code 0, zero warnings):
  - `dist/index.html` `0.75 kB` (gzip `0.43 kB`)
  - `dist/assets/index-AkwIYpl5.css` `34.28 kB` (gzip `7.03 kB`)
  - `dist/assets/index-rrrLr38B.js` `319.79 kB` (gzip `94.60 kB`)
  - `✓ built in 1.67s`
- **Production CSS check**: `--color-navy:#142b40`, `--color-teal:#176d64`, `--color-canvas:#f5f6f8`, `--color-line:#dce1e6`, `bg-navy`, `bg-teal`, `text-teal`, `bg-teal-soft`, `border-teal-border`, `lg\:sticky`, `overflow-x-auto`, `tabular-nums`, `font-mono`, `divide-y`, `rounded-md` all verified **`True`**.
- **CSV SHA-256 integrity**: `fad7d590ec092e0fd3c67a2cd499b39f7e7a84906cfc5357fde6277b1a572e09` (`pub matches orig: true`, `dist matches orig: true`).
- **Production preview probe** (`vite preview --port 4191`):
  - `preview index.html HTTP 200 hasTitle: true`
  - `preview /data/companies.csv HTTP 200 bytes=61117 rows=600`
- **Suppressed-type scan (`src/`)**: `0` matches for `: any`, `as any`, `@ts-ignore`, `@ts-nocheck`.

## Trade-offs & Remaining Limitations

- **Single-line desktop table vs. ultra-wide screens**: `CompanyTable` includes `overflow-x-auto` so narrow laptop widths (`1024px`) scroll horizontally inside the table container rather than overflowing the viewport, while cards remain the default on `< 768px`.
- **Preserving `"Find the right company."` assertion**: Kept naturally as the lead phrase inside the `Company Directory` subtitle (`"Find the right company. Search by current name, former name, or CIN."`) so zero assertions in `App.interaction.test.tsx` needed to be removed or weakened.
- **Browser screenshot verification**: Automated Chrome DevTools verification remains unavailable in this environment (`DevToolsActivePort` not present). Manual inspection of the live workspace at `320px`, `375px`, `390px`, `768px`, `1024px`, and `1440px` is still recommended before redeploying to Vercel.
- No commits, pushes, or deployments were executed.
