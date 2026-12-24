Act as a senior frontend engineer, software architect and product designer.

We are building a take-home internship assignment for FileSure called "FileSure – Intelligent Company Search".

The application will be evaluated on search accuracy, design quality, mobile responsiveness, code quality, edge-case handling and the candidate's ability to explain the implementation.

### Assignment requirements

- Search companies by current name, old name or company registration number.
- Support spelling mistakes using fuzzy search.
- Distinguish companies with identical or similar names.
- Filter by state and company status.
- Provide helpful empty states and no-result suggestions.
- Handle empty, incorrect and extremely long search inputs.
- Deploy the final application publicly on Vercel.

### Dataset

The provided companies.csv contains 600 records and seven columns:

- company_number
- name
- old_name
- state
- incorporated
- status
- paid_up_capital_inr

Known dataset observations:

- 600 unique company numbers.
- 424 unique company names.
- 90 records have old names.
- 510 records have missing old names.
- 10 states or union territories.
- Four statuses: Active, Strike Off, Amalgamated and Under Liquidation.
- Some companies have identical registered names.

Independently verify these observations against the actual CSV. Do not generate replacement data or modify the original records.

### Technology stack

- React with Vite
- TypeScript
- Tailwind CSS
- Fuse.js
- Papa Parse
- Lucide React
- Vitest
- ESLint
- npm

Use a lightweight client-side architecture. Do not introduce a backend, database, authentication, paid APIs or unnecessary dependencies.

### Phase 1 scope

1. Inspect the current project directory and actual CSV.
2. Initialize a clean React and TypeScript project using Vite.
3. Install and configure the required dependencies using compatible versions.
4. Configure Tailwind CSS correctly for the installed version.
5. Preserve the original CSV in public/data/companies.csv.
6. Create a strongly typed Company interface matching the actual CSV schema.
7. Implement a reusable CSV loading and parsing utility.
8. Safely handle missing old names, numeric capital values and invalid records.
9. Verify that all 600 valid records load successfully without deduplicating companies by name.
10. Create a maintainable folder structure separating components, search logic, data utilities, types and tests.
11. Add an initial minimal application screen that confirms the dataset has loaded.
12. Add loading and data-loading error states.
13. Add initial data parsing tests.
14. Run the development server, tests, lint and production build.
15. Create a README explaining the project, architecture and local setup.

### Engineering rules

- Use company_number as the unique identifier.
- Do not hardcode dataset statistics into application logic.
- Do not fabricate test results.
- Do not silently ignore errors.
- Avoid unnecessary abstractions and overengineering.
- Keep the implementation beginner-friendly and easy to explain during a live interview.
- Explain important technical decisions and trade-offs.
- Preserve the original dataset.

### Final report

After completing Phase 1, provide:

- Files created and modified.
- Actual dataset analysis.
- Architecture explanation.
- Commands executed.
- Test and build results.
- Any errors encountered and how they were resolved.
- Remaining issues, if any.
- Instructions to run the application locally.

Complete Phase 1 only. Do not implement the final search algorithm or premium UI yet. Stop after verification and wait for my approval before starting Phase 2.