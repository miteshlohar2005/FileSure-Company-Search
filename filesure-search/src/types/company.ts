export type CompanyStatus = 'Active' | 'Strike Off' | 'Amalgamated' | 'Under Liquidation';

export interface Company {
  company_number: string;
  name: string;
  old_name: string | null;
  state: string;
  incorporated: string; // ISO date string YYYY-MM-DD
  status: CompanyStatus;
  paid_up_capital_inr: number;
}

export interface DatasetStats {
  totalRecords: number;
  uniqueCompanyNumbers: number;
  uniqueNames: number;
  recordsWithOldName: number;
  recordsWithoutOldName: number;
  statesCount: number;
  statusesCount: number;
}
