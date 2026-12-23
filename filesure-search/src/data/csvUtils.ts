import type { Company, DatasetStats, CompanyStatus } from "../types/company";

const DEFAULT_CSV_PATH = "data/companies.csv";

// Parse CSV string into Company[] with safe handling
export function parseCsvContent(csvText: string): Company[] {
  const rows = csvText.trim().split("\n");

  if (rows.length < 2) {
    console.warn("CSV has no data rows");
    return [];
  }

  // Skip header row, parse data
  const companies: Company[] = [];

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i].trim();
    if (!row) continue;

    const fields = row.split(",");
    if (fields.length < 7) {
      console.warn(`Skipping malformed row ${i + 1}: insufficient columns`);
      continue;
    }

    const company_number = fields[0].trim();
    const name = fields[1].trim();
    const old_name = fields[2]?.trim() ? fields[2].trim() : null;
    const state = fields[3].trim();
    const incorporated = fields[4].trim();
    const status = fields[5].trim() as CompanyStatus;
    const paid_up_capital_str = fields[6].trim();

    // Validate required fields
    if (!company_number || !name) {
      console.warn(`Skipping row ${i + 1}: missing company_number or name`);
      continue;
    }

    // Parse paid_up_capital_inr safely
    let paid_up_capital_inr = 0;
    if (paid_up_capital_str) {
      const parsed = parseInt(paid_up_capital_str, 10);
      if (!isNaN(parsed)) {
        paid_up_capital_inr = parsed;
      }
    }

    // Validate status
    const validStatuses: CompanyStatus[] = ['Active', 'Strike Off', 'Amalgamated', 'Under Liquidation'];
    const normalizedStatus = validStatuses.includes(status) ? status : 'Active';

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

  return companies;
}

// Compute dataset statistics
export function computeStats(companies: Company[]): DatasetStats {
  const totalRecords = companies.length;
  const uniqueCompanyNumbers = new Set(companies.map(c => c.company_number)).size;
  const uniqueNames = new Set(companies.map(c => c.name)).size;
  const recordsWithOldName = companies.filter(c => c.old_name !== null).length;
  const recordsWithoutOldName = companies.filter(c => c.old_name === null).length;

  const states = new Set(companies.map(c => c.state));
  const statuses = new Set(companies.map(c => c.status));

  return {
    totalRecords,
    uniqueCompanyNumbers,
    uniqueNames,
    recordsWithOldName,
    recordsWithoutOldName,
    statesCount: states.size,
    statusesCount: statuses.size,
  };
}

// Load CSV from file path (for production use with vite fetch)
// For Vitest/jest, parseCsvContent can be called directly with CSV text
export async function loadCsvFromPath(path: string = DEFAULT_CSV_PATH): Promise<string[]> {
  try {
    const response = await fetch(new URL(path, import.meta.url || new URL('.', import.meta.url)).href);
    if (!response.ok) {
      throw new Error(`Failed to load CSV: ${response.statusText}`);
    }
    const text = await response.text();
    return text.split("\n");
  } catch (error) {
    console.error("CSV loading error:", error);
    throw error;
  }
}

// Main export: parse CSV content string (for testing)
export async function loadAndParseCompaniesFromText(csvText: string): Promise<{ companies: Company[], stats: DatasetStats }> {
  const companies = parseCsvContent(csvText);
  const stats = computeStats(companies);
  return { companies, stats };
}
