Act as a senior search relevance engineer, TypeScript developer and software quality engineer.

We have completed Phase 1 of the FileSure Company Search take-home assignment. The project uses React, TypeScript, Vite, Tailwind CSS, Fuse.js, Papa Parse and Vitest.

The dataset contains 600 fictional companies, including duplicate registered names, former names, unique company numbers, states, incorporation dates, statuses and paid-up capital.

Your task is to implement Phase 2: a highly accurate, fast, deterministic and explainable company search engine.

## 1. Inspect existing implementation

Before making changes:

- Read the existing project structure and source files.
- Inspect src/search/useSearch.ts, App.tsx, CSV utilities and company types.
- Investigate why the previous implementation was changed from a React hook to an asynchronous function.
- Check whether unnecessary asynchronous processing or stale search results could occur.
- Identify weaknesses in the existing ranking and fuzzy matching.
- Inspect actual dataset examples, especially duplicate names, near-identical names and former names.

Do not blindly rewrite working code.

## 2. Query normalization

Implement reusable normalization utilities that handle:

- Case-insensitive matching.
- Leading and trailing whitespace.
- Multiple spaces.
- Punctuation and separators.
- Common legal suffix variations such as Pvt Ltd, Private Limited, Ltd and Limited.
- LLP and Limited Liability Partnership where appropriate.
- Company number formatting differences.

Preserve original company names for display. Never modify the source CSV.

Avoid normalization rules that incorrectly merge distinct company identities.

## 3. Search ranking

Implement a deterministic relevance ranking strategy.

Prioritize:

1. Exact company number match.
2. Exact current registered name match.
3. Exact former name match.
4. Normalized name match.
5. Prefix and meaningful token matches.
6. Fuzzy matches on current and former names.

Use Fuse.js for typo-tolerant search. Tune its configuration using actual dataset examples rather than arbitrary thresholds.

Do not introduce phonetic matching or additional search libraries unless testing demonstrates a genuine need.

Support partial company numbers, but avoid returning misleading fuzzy company number matches. If typo tolerance is implemented for company numbers, apply strict constraints and clearly distinguish approximate matches from exact matches.

Ensure exact matches cannot be displaced by weaker fuzzy matches.

## 4. Duplicate and similar company names

- Never deduplicate companies by name.
- Use company_number as the unique identifier.
- Preserve every distinct matching company.
- Ensure identical names in different states remain independently searchable.
- Ensure companies with identical names and states can still be distinguished using registration numbers and incorporation dates.
- Apply a deterministic tie-breaking strategy.

## 5. Match metadata

Each search result should include useful metadata such as:

- Company record.
- Match type.
- Matched field.
- Relevance score, if useful internally.
- Former name match information.
- Matching text ranges where reliable.

Allow the UI to explain why a result appeared, for example:

- Exact company number
- Formerly known as
- Similar name

Do not display uncalibrated similarity scores as confidence percentages.

## 6. State and status filtering

- Support state and status filters independently.
- Combine filters using AND logic.
- Ensure filters work with empty and non-empty search queries.
- Derive available filter options from the actual dataset.
- Support clearing individual filters and resetting all filters.
- Preserve relevance ordering after filtering.

## 7. Edge cases

Handle:

- Empty queries.
- Whitespace-only queries.
- Single-character queries.
- Extremely long input.
- Random gibberish.
- Special characters.
- Numeric-only queries.
- Missing former names.
- Multiple spelling mistakes.
- Transposed characters.
- Exact duplicate registered names.
- Legal suffix variations.
- Filters that produce zero results.

Prevent broad fuzzy matching from showing irrelevant results for meaningless queries.

## 8. Performance

The dataset contains only 600 records.

- Keep search client-side.
- Build and reuse the Fuse.js index.
- Avoid rebuilding the index on every keystroke.
- Avoid repeatedly fetching or parsing the CSV.
- Prefer simple synchronous search logic where appropriate.
- Prevent stale results during rapid typing.
- Measure search performance instead of inventing latency numbers.

Do not introduce a backend, database, external AI API or unnecessary dependencies.

## 9. Automated testing

Preserve existing CSV tests and add comprehensive search tests.

Use both controlled test fixtures and actual dataset records.

Cover at least:

- Exact company name ranking.
- Exact company number ranking.
- Former name search.
- Single-character deletion, insertion and substitution.
- Character transposition.
- Case-insensitive search.
- Extra whitespace.
- Legal suffix normalization.
- Partial name search.
- Partial company number search.
- Duplicate company names.
- Near-identical company names.
- State filter.
- Status filter.
- Combined filters.
- Empty query.
- Gibberish query.
- Extremely long query.
- Missing former names.
- Deterministic result ordering.

Create at least 30 meaningful search test cases.

Build a small relevance evaluation set using actual company records. Define expected matching company numbers before running the search. Report top-1 and top-5 retrieval accuracy for unambiguous queries and recall for ambiguous duplicate-name queries.

Never hardcode search results or weaken assertions merely to make tests pass.

## 10. Verification

Run:

- npm run lint
- npx tsc -b
- npx vitest run
- npm run build

Manually verify the existing UI against the improved search engine.

## 11. Documentation

Update README with:

- Search architecture.
- Ranking strategy.
- Normalization rules.
- Fuzzy search configuration.
- Performance measurements.
- Known limitations.
- Test commands.

Document genuine AI implementation mistakes and how they were identified and corrected. Do not fabricate mistakes.

## Final report

Provide:

1. Files created and modified.
2. Previous implementation weaknesses.
3. Search architecture and ranking explanation.
4. Actual dataset search examples.
5. Expected versus actual results.
6. Search relevance evaluation metrics.
7. Performance measurements.
8. Test, lint, TypeScript and build results.
9. Remaining limitations.
10. A beginner-friendly explanation suitable for a live technical interview.

The targeted stabilization step is approved. The reported baseline is now 39/39 passing tests, successful TypeScript compilation, clean lint and a successful production build.

Preserve this working baseline. Do not rewrite the search engine or App.tsx unnecessarily.

Your next task is to complete the remaining Phase 2 quality evaluation and documentation.

### Step 1: Audit the current search implementation

Inspect the actual implementation and verify:

- Whether Fuse.js is currently used.
- Whether current and former names both support fuzzy matching.
- Whether company number typo tolerance is implemented.
- Whether empty queries with active filters return appropriate companies.
- Whether legal entity types such as LLP and Private Limited remain distinguishable.
- Whether all distinct company numbers are preserved.
- Whether exact-match short-circuiting incorrectly hides relevant similar companies.
- Whether filters are applied correctly when exact matches exist outside the selected state or status.

Add targeted regression tests for any missing coverage, especially filter-only searches, misspelled former names, similar companies and company number typos.

Preserve all existing 39 tests.

### Step 2: Create a search relevance evaluation

Create a reproducible evaluation script using the actual companies.csv dataset.

Define at least 30 representative evaluation queries with expected company numbers before executing the evaluation.

Include exact company names, former names, misspellings, partial names, company numbers, duplicate names and near-identical company names.

Measure:

- Top-1 accuracy for unambiguous queries.
- Top-5 accuracy for unambiguous queries.
- Duplicate-name recall.
- Failed queries.
- Expected versus actual results.

Do not modify expected answers after seeing the results.

### Step 3: Compare fuzzy search algorithms

Evaluate the existing custom fuzzy algorithm against Fuse.js using the same evaluation cases.

Use an isolated evaluation implementation so the working application is not destabilized.

Compare relevance, false positives and execution time.

Retain the existing algorithm if it demonstrates better or comparable results. Otherwise, make only targeted improvements and rerun all tests.

Document the final algorithm choice with measured evidence.

### Step 4: Performance benchmark

Measure actual search performance using all 600 company records.

Report:

- Index initialization or search preparation time, if applicable.
- Average query execution time.
- Median execution time.
- P95 execution time.
- Maximum execution time.
- Number of benchmark queries.
- Test environment and methodology.

Use performance.now() and multiple iterations after warm-up.

Do not confuse Vitest suite duration with individual search latency.

### Step 5: Resolve the Vite warning

Investigate the existing `new URL(".", import.meta.url)` warning in csvUtils.ts.

Apply a minimal fix only if necessary and safe.

Verify that CSV loading works in both development and production builds.

Do not suppress the warning merely to hide it.

### Step 6: Documentation

Update README.md with:

- Project overview.
- Search architecture.
- Relevance ranking.
- Normalization rules.
- Algorithm comparison and selection.
- Actual accuracy metrics.
- Actual performance measurements.
- Development and testing commands.
- Known limitations.

Create PHASE2_AUDIT.md documenting genuine AI mistakes and corrections, including:

- Incorrect claims about completed tests.
- Broken fs mock returning an empty string.
- Missing getNameStem helper.
- Incorrect fuzzy result object handling.
- Search data flow issues.
- TypeScript and syntax errors.
- Actual verification evidence.

### Step 7: Final verification

Execute:

npm run lint

npx tsc -b

npx vitest run --reporter=verbose

npm run build

Execute the relevance evaluation and benchmark scripts.

Provide actual terminal outputs and measured results.

Do not delete, skip or weaken existing tests.

Do not redesign the UI.

Do not commit, push or deploy.

Do not repeatedly ask for confirmation. Complete these tasks autonomously while preserving the stable baseline.

Complete Phase 2 only.

Do not redesign the entire UI, deploy to Vercel, commit or push changes. Premium UI/UX design will be handled separately in Phase 3.

Stop after verification and wait for my approval.