Act as a senior product designer, frontend engineer, UX researcher and accessibility specialist.

We are building FileSure Company Search, a professional company discovery application for Chartered Accountants, lawyers, compliance professionals and business owners.

Phase 1 and Phase 2 are complete.

The existing application has:
- 600 fictional Indian company records.
- React, TypeScript, Vite and Tailwind CSS.
- Hybrid deterministic and Fuse.js search.
- 57 passing automated tests.
- 96.9% measured Top-1 accuracy.
- 100% measured Top-5 accuracy.
- State and status filters.
- Former-name matching.
- Search result metadata.
- Approximately 6.56 ms measured average search latency.

Your task is Phase 3: transform the existing functional application into a polished, premium, production-quality search experience.

### 1. Design direction

Create a sophisticated enterprise SaaS interface.

The design should feel trustworthy, modern, minimal, professional and purpose-built for business research.

Use:
- Clean white and soft slate backgrounds.
- Deep navy typography.
- Refined blue primary accents.
- Consistent spacing.
- Subtle borders and shadows.
- Professional typography.
- Lucide icons.
- Restrained, purposeful animations.
- Accessible contrast.

Avoid excessive gradients, glassmorphism, neon effects, oversized rounded cards, decorative animations and generic AI-generated dashboard aesthetics.

Do not copy another company's branding or website.

### 2. Header and branding

Create a professional header with:
- FileSure Company Search branding.
- A simple, original search or company-related brand mark.
- A clear company discovery label.
- Minimal navigation.
- Responsive mobile layout.

Do not imply that the application is an official government registry.

### 3. Initial search experience

Create an elegant initial search section with:
- A strong heading such as "Find the right company."
- A short description explaining current-name, former-name and company-number search.
- A prominent search input.
- Search icon and clear button.
- Useful keyboard interactions.
- Helpful example queries derived from the actual dataset.

Make the search input the primary visual focus.

Show useful dataset statistics derived dynamically from the CSV, such as total companies, covered states and available company statuses.

Do not hardcode dataset statistics.

### 4. Search results experience

After searching, transition to a compact professional results layout.

Keep the search bar accessible.

Show:
- Number of matching companies.
- Active filters.
- Search result explanations.
- Relevant match types.
- Clear result hierarchy.

Every company result must display:
- Current registered company name.
- Unique company number.
- Former name when available.
- State.
- Incorporation date or year.
- Company status.
- Paid-up capital in Indian currency formatting.

Use clear, accessible status badges for Active, Strike Off, Amalgamated and Under Liquidation.

Make duplicate and near-identical company names easy to distinguish using their unique company numbers, states, incorporation dates and statuses.

Never merge companies based on their names.

### 5. Search result explanations

Use the existing SearchResult metadata.

Show meaningful explanations such as:
- Exact company number match.
- Exact registered name match.
- Former company name match.
- Similar company name.
- Partial name match.

Highlight matched text where technically appropriate.

Do not display invented confidence percentages.

### 6. Filter interface

Design professional state and company status filters.

Requirements:
- Dynamic options derived from the dataset.
- Clear selected states.
- Individual filter removal.
- Reset all filters.
- Combined AND filtering.
- Filter-only search support.
- Responsive filter layout.

Filters should be immediately understandable without instructions.

### 7. Empty and edge states

Design polished and useful states for:
- Initial empty search.
- Loading.
- CSV loading failure.
- No matching companies.
- Misspelled queries.
- Extremely long queries.
- Filters producing zero results.

Provide useful recovery actions, such as clearing filters or adjusting the search query.

Do not show fake company results.

### 8. Responsive design

Ensure excellent usability at:
- 320px.
- 375px.
- 390px.
- 768px.
- 1024px.
- 1440px.

On mobile:
- No horizontal overflow.
- Readable company numbers.
- Comfortable touch targets.
- Compact result cards.
- Accessible filters.
- Properly wrapping long company names.

Desktop should feel spacious without wasting excessive screen space.

### 9. Accessibility

Implement:
- Semantic HTML.
- Accessible search and filter labels.
- Keyboard navigation.
- Visible focus indicators.
- Appropriate ARIA attributes.
- Screen-reader-friendly result announcements.
- Accessible contrast.
- Reduced-motion support.

### 10. Performance and code quality

Preserve the existing hybrid search architecture.

Do not rewrite the working search engine.

Preserve all 57 existing tests.

Avoid unnecessary dependencies and expensive animations.

Use reusable components where appropriate, such as:
- Header
- SearchBar
- SearchFilters
- CompanyCard
- StatusBadge
- MatchExplanation
- EmptyState
- LoadingState
- DatasetStats
- Footer

Remove unused default Vite and React assets when safe.

Add a professional page title, favicon and meta description.

### 11. Data transparency

Clearly indicate that the application uses a fictional demonstration dataset provided for the assignment.

Do not imply that company information is live, legally verified or retrieved from the official MCA registry.

### 12. Visual verification

Run the application and inspect the actual rendered interface.

Verify desktop and mobile layouts.

Test:
- Exact company number.
- Exact registered name.
- Misspelled company name.
- Former company name.
- Duplicate company names.
- State and status filters.
- Filter-only searches.
- No results.
- Long queries.

Fix visual defects, overflow, alignment problems and broken interactions.

### 13. Final technical verification

Run:

npm run lint

npx tsc -b

npx vitest run

npm run build

All existing tests must continue passing.

Update README.md with the UI architecture and design decisions.

Create PHASE3_AUDIT.md documenting implemented components, responsive checks, accessibility considerations, visual decisions and known limitations.

### Final deliverables

Provide:
1. Files created and modified.
2. Design rationale.
3. Implemented UI features.
4. Desktop and mobile screenshots, if available.
5. Actual test and build outputs.
6. Remaining issues, if any.

Do not falsely claim that visual or accessibility checks were performed if they were not.

Do not commit, push or deploy.

Do not begin Phase 4.

Complete Phase 3 autonomously without repeatedly requesting routine implementation approval.

Start implementation now.