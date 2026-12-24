Act as a senior QA engineer, software architect, accessibility specialist and technical reviewer.

FileSure Company Search has completed Phases 1–4.

The application currently includes:
- 600 fictional company records.
- Hybrid deterministic and Fuse.js search.
- Exact, former-name, partial CIN and typo-tolerant search.
- State and status filtering.
- Duplicate company differentiation.
- Premium responsive UI.
- Company comparison for up to three records.
- 71 passing automated tests.
- Phase 1–4 audit documentation.

Your task is Phase 5: FINAL QUALITY ASSURANCE AND PRODUCTION READINESS.

Do not redesign the application or introduce unnecessary features.

## STEP 1: Assignment requirement audit

Review the original FileSure assignment requirements against the actual implementation.

Create a requirement-by-requirement compliance matrix.

Verify:
- All 600 records are available.
- Current company name search.
- Former company name search.
- Company registration number search.
- Misspelled query handling.
- Similar and duplicate company differentiation.
- State and status filters.
- Empty search handling.
- No-result handling.
- Extremely long query handling.
- Professional desktop and mobile experience.

Identify genuine gaps and fix them without changing the established design.

## STEP 2: Search accuracy verification

Run the existing relevance evaluation and benchmark scripts.

Verify:
- Exact matches rank above approximate matches.
- Former-name collisions are preserved.
- Duplicate records are never merged by name.
- CIN typo handling works.
- Generic company suffixes do not overwhelm results.
- Unrelated queries do not produce misleading matches.
- State and status filters use AND logic.
- Ranking remains deterministic.

Report actual Top-1, Top-5, duplicate recall, noise false positives, median latency and P95 latency.

Do not invent metrics or change expected evaluation answers to improve scores.

## STEP 3: Dataset integrity

Verify:
- Exactly 600 records.
- 600 unique company numbers.
- 424 unique registered names.
- 90 records with former names.
- 10 states or union territories.
- 4 company statuses.
- Original CSV and public CSV are byte-for-byte identical.
- No records were fabricated, removed or modified.

Calculate these values from the actual dataset.

## STEP 4: UI interaction testing

Test:
- Search button.
- Enter-key submission.
- Clickable example queries.
- Clear search.
- Reset all filters.
- Individual filter removal.
- Filter-only search.
- Back to overview.
- Copy CIN success and failure handling.
- Best Match indicator.
- Former-name explanations.
- Duplicate-name messages.
- Long-query recovery.
- Loading and error states.
- No-result recovery actions.

## STEP 5: Company comparison testing

Verify:
- Selecting one, two and three companies.
- Preventing a fourth selection.
- Selecting and deselecting companies.
- Opening and closing the comparison dialog.
- Escape-key handling.
- Removing individual companies.
- Clearing all selected companies.
- Correct metadata for each selected company.
- No duplicate selection of the same CIN.
- Selection behavior when search queries or filters change.
- Mobile comparison usability.
- Sticky comparison bar does not obscure important content.

Verify keyboard focus trapping and focus restoration inside the comparison dialog. Fix genuine accessibility issues.

Add meaningful automated tests for comparison state and interaction logic where practical.

## STEP 6: Responsive verification

Test actual rendered layouts at:
- 320px
- 375px
- 390px
- 768px
- 1024px
- 1440px

Check:
- Horizontal overflow.
- Clipped text.
- Search input alignment.
- Filter accessibility.
- Company card readability.
- Comparison modal scrolling.
- Touch targets.
- Footer readability.

If browser tools are unavailable, explicitly mark visual checks as pending manual verification.

Never fabricate screenshots or browser test results.

## STEP 7: Accessibility audit

Verify:
- Semantic HTML.
- Accessible input labels.
- Keyboard navigation.
- Visible focus indicators.
- Modal focus management.
- Screen-reader announcements.
- Color contrast.
- Reduced-motion support.
- Status information is not communicated through color alone.

Fix genuine issues.

## STEP 8: Security and code quality

Check for:
- Hardcoded secrets or API keys.
- Accidental environment files.
- Unnecessary dependencies.
- Unused imports and components.
- Debug console logs.
- Unsafe HTML rendering.
- Suppressed TypeScript errors.
- Broken links.
- Default Vite assets.
- Incorrect branding.
- Misleading government affiliation.
- Missing fictional dataset disclaimer.

Do not automatically apply breaking dependency upgrades.

## STEP 9: Production readiness

Verify:
- Fresh dependency installation using npm ci.
- Production build.
- Production preview.
- CSV loads successfully in production.
- Application works without a backend.
- No paid APIs or services are required.
- Compatibility with Vercel static hosting.
- Correct browser title, favicon and metadata.

Document the correct Vercel root directory, build command and output directory.

Do not deploy yet.

## STEP 10: Final technical verification

Run:

npm run lint

npx tsc -b

npx vitest run --reporter=verbose

npm run build

Run the existing relevance evaluation and benchmark scripts.

Requirements:
- Zero lint errors and warnings.
- Zero TypeScript errors.
- All 71 existing tests preserved and passing.
- All new tests passing.
- Successful production build.
- No search accuracy regression.

## STEP 11: Final documentation

Update README.md with:
- Project overview.
- Problem statement.
- Solution.
- Features.
- Technology stack.
- Architecture.
- Search algorithm explanation.
- Dataset details.
- Local setup instructions.
- Testing commands.
- Actual performance metrics.
- Design decisions.
- Known limitations.
- Vercel deployment instructions.

Create PHASE5_AUDIT.md containing:
- Assignment compliance matrix.
- Test results.
- Bugs discovered and fixed.
- Accessibility findings.
- Dataset integrity evidence.
- Production readiness checklist.
- Genuine AI mistakes and corrections.
- Remaining manual verification requirements.

Preserve all existing audit documents and AI conversation history.

## FINAL RULES

- Do not add unnecessary features.
- Do not redesign the working UI.
- Do not rewrite the working search engine.
- Do not modify the original dataset.
- Do not weaken existing tests.
- Do not fabricate verification evidence.
- Do not commit or push.
- Do not deploy.
- Do not submit the assignment.

Complete the audit, fix genuine defects, and provide an evidence-based final report.

START PHASE 5 NOW.