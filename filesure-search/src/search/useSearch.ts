import type { Company, DatasetStats, CompanyStatus } from "../types/company";

export interface SearchFilters {
  state?: string;
  status?: string;
}

export interface SearchResults {
  results: Company[];
  stats: DatasetStats;
  query: string;
}

/**
 * Perform a fuzzy search against the company dataset.
 * @param query The search text
 * @param filters Optional state and status filters
 */
export async function performSearch(
  query: string,
  filters: SearchFilters = {}
): Promise<SearchResults> {
  // Load CSV data
  const csvText = await fetch(new URL("data/companies.csv", import.meta.url || new URL(".", import.meta.url)).href).then(res => res.text());

  // Parse CSV manually
  const lines = csvText.trim().split("\n");
  const companies: Company[] = [];

  for (let i = 1; i < lines.length; i++) {
    const row = lines[i].trim();
    if (!row) continue;

    const fields = row.split(",");
    if (fields.length < 7) continue;

    const company_number = fields[0].trim();
    const name = fields[1].trim();
    const old_name = fields[2]?.trim() ? fields[2].trim() : null;
    const state = fields[3].trim();
    const incorporated = fields[4].trim();
    const status = fields[5].trim() as CompanyStatus || "Active";
    const paid_up_capital_str = fields[6].trim();
    let paid_up_capital_inr = 0;
    if (paid_up_capital_str) {
      const parsed = parseInt(paid_up_capital_str, 10);
      if (!isNaN(parsed)) {
        paid_up_capital_inr = parsed;
      }
    }
    const validStatuses = ["Active", "Strike Off", "Amalgamated", "Under Liquidation"];
    const normalizedStatus = validStatuses.includes(status) ? status : "Active";

    companies.push({
      company_number,
      name,
      old_name,
      state,
      incorporated,
      status: normalizedStatus,
      paid_up_capital_inr,
    });
  }

  // Compute stats
  const uniqueCompanyNumbers = new Set(companies.map(c => c.company_number)).size;
  const uniqueNames = new Set(companies.map(c => c.name)).size;
  const recordsWithOldName = companies.filter(c => c.old_name !== null).length;
  const recordsWithoutOldName = companies.filter(c => c.old_name === null).length;
  const states = new Set(companies.map(c => c.state));
  const statuses = new Set(companies.map(c => c.status));

  const stats: DatasetStats = {
    totalRecords: companies.length,
    uniqueCompanyNumbers,
    uniqueNames,
    recordsWithOldName,
    recordsWithoutOldName,
    statesCount: states.size,
    statusesCount: statuses.size,
  };

  if (!query.trim()) {
    return { results: [], stats, query: "" };
  }

  // Simple fuzzy search - character-level matching
  const lowerQuery = query.toLowerCase().trim();

  // Score each company by how well it matches
  const scored = companies.map(company => {
    const fullText = `${company.name} ${company.old_name || ''} ${company.company_number} ${company.state}`.toLowerCase();
    let score = 0;

    // Check for exact/partial name match
    if (fullText.includes(lowerQuery)) {
      // Calculate match position - earlier matches score higher
      const pos = fullText.indexOf(lowerQuery);
      score = 100 - pos;

      // Bonus for matching name specifically
      if (company.name.toLowerCase().includes(lowerQuery)) {
        score += 50;
      }
      // Bonus for matching old_name
      if (company.old_name && company.old_name.toLowerCase().includes(lowerQuery)) {
        score += 30;
      }
      // Bonus for matching company_number
      if (company.company_number.includes(lowerQuery)) {
        score += 20;
      }
      // Bonus for matching state
      if (company.state.toLowerCase().includes(lowerQuery)) {
        score += 10;
      }
    }

    return { company, score };
  });

  // Sort by score (highest first)
  scored.sort((a, b) => b.score - a.score);

  // Filter out low-scoring results (threshold)
  const THRESHOLD = 10;
  const filtered = scored.filter(s => s.score >= THRESHOLD);

  // Deduplicate by company_number, keeping first occurrence
  const seen = new Set<string>();
  const deduped = filtered.filter(s => {
    if (seen.has(s.company.company_number)) return false;
    seen.add(s.company.company_number);
    return true;
  });

  // Map to results
  const results = deduped.map(s => s.company);

  // Apply state filter
  let finalResults = filters.state
    ? results.filter(r => r.state === filters.state)
    : [...results];

  // Apply status filter
  if (filters.status) {
    finalResults = finalResults.filter(r => r.status === filters.status);
  }

  // Compute final stats (only for filtered results)
  const finalUniqueCompanyNumbers = new Set(finalResults.map(c => c.company_number)).size;
  const finalUniqueNames = new Set(finalResults.map(c => c.name)).size;
  const finalRecordsWithOldName = finalResults.filter(c => c.old_name !== null).length;
  const finalRecordsWithoutOldName = finalResults.filter(c => c.old_name === null).length;

  const finalStats: DatasetStats = {
    totalRecords: finalResults.length,
    uniqueCompanyNumbers: finalUniqueCompanyNumbers,
    uniqueNames: finalUniqueNames,
    recordsWithOldName: finalRecordsWithOldName,
    recordsWithoutOldName: finalRecordsWithoutOldName,
    statesCount: finalResults.length > 0 ? new Set(finalResults.map(c => c.state)).size : 0,
    statusesCount: finalResults.length > 0 ? new Set(finalResults.map(c => c.status)).size : 0,
  };

  return {
    results: finalResults,
    stats: finalStats,
    query,
  };
}
