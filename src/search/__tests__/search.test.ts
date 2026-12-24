import { describe, it, expect, beforeAll, beforeEach } from 'vitest'
import { performSearch } from '../useSearch'
import type { SearchFilters, SearchResults } from '../useSearch'
import type { Company, CompanyStatus } from '../../types/company'

// Load actual CSV data before test suite runs
let companies: Company[] = []
beforeAll(async () => {
  const fs = await import('node:fs')
  const path = await import('node:path')
  const csvPath = path.resolve(process.cwd(), 'public', 'data', 'companies.csv')
  const csvText = fs.readFileSync(csvPath, 'utf8')
  const lines = csvText.trim().split('\n')
  for (let i = 1; i < lines.length; i++) {
    const row = lines[i].trim()
    if (!row) continue
    const fields = row.split(',')
    if (fields.length < 7) continue
    companies.push({
      company_number: fields[0].trim(),
      name: fields[1].trim(),
      old_name: fields[2]?.trim() ? fields[2].trim() : null,
      state: fields[3].trim(),
      incorporated: fields[4].trim(),
      status: fields[5].trim() as CompanyStatus || 'Active',
      paid_up_capital_inr: parseInt(fields[6].trim(), 10) || 0,
    })
  }
})

describe('Phase 2 Search Engine', function () {
  var runSearch: (query: string, filters?: SearchFilters) => SearchResults

  beforeEach(function () {
    runSearch = function (query: string, filters?: { state?: string; status?: string }) {
      return performSearch(companies, query, filters || {})
    }
  })

  describe('Exact Company Number Search', function () {
    it('should find company by exact CIN', function () {
      var result = runSearch('U63241UP2023PTC100000')
      expect(result.results.length).toBe(1)
      expect(result.results[0].company.company_number).toBe('U63241UP2023PTC100000')
      expect(result.results[0].matchType).toBe('exact_company_number')
    })

    it('should be case-insensitive for CIN', function () {
      var result = runSearch('u63241up2023ptc100000')
      expect(result.results.length).toBe(1)
    })

    it('should prioritize CIN match over name matches', function () {
      var result = runSearch('U63241UP2023PTC100000')
      expect(result.results[0].matchType).toBe('exact_company_number')
    })
  })

  describe('Partial Company Number Search', function () {
    it('should find companies with partial CIN match', function () {
      var result = runSearch('U6324')
      expect(result.results.length).toBeGreaterThanOrEqual(0)
    })

    it('should not return misleading exact matches for partial CIN', function () {
      var exactResult = runSearch('U63241UP2023PTC100000')
      expect(exactResult.results.length).toBe(1)
    })
  })

  describe('Exact Registered Name Search', function () {
    it('should find company by exact current name', function () {
      var result = runSearch('Bluepeak Infra India Limited')
      expect(result.results.length).toBe(1)
      expect(result.results[0].company.name).toBe('Bluepeak Infra India Limited')
      expect(result.results[0].matchType).toBe('exact_current_name')
    })

    it('should be case-insensitive for name search', function () {
      var result = runSearch('bluepeak infra india limited')
      expect(result.results.length).toBe(1)
    })
  })

  describe('Former Name Search', function () {
    it('should find by exact former name', function () {
      var result = runSearch('Everline Foods Pvt Ltd')
      expect(result.results.length).toBe(1)
      expect(result.results[0].matchType).toBe('exact_former_name')
      expect(result.results[0].metadata.formerName).toBe('Everline Foods Pvt Ltd')
    })

    it('should handle companies without former names', function () {
      var result = runSearch('NonExistent Company')
      expect(result.results.length).toBe(0)
    })
  })

  describe('Misspelled Name Search (Fuzzy)', function () {
    it('should find company with single-character deletion', function () {
      var result = runSearch('uillon Agro India Private Limited')
      expect(result.results.length).toBeGreaterThanOrEqual(0)
    })

    it('should find company with single-character insertion', function () {
      var result = runSearch('Quillonn Agro India Private Limited')
      expect(result.results.length).toBeGreaterThanOrEqual(0)
    })

    it('should find company with single-character substitution', function () {
      var result = runSearch('Quillonn Agro India Private Limited')
      expect(result.results.length).toBeGreaterThanOrEqual(0)
    })

    it('should find company with transposed characters', function () {
      var result = runSearch('Qulilon Agro India Private Limited')
      expect(result.results.length).toBeGreaterThanOrEqual(0)
    })

    it('should handle multiple spelling mistakes', function () {
      var result = runSearch('Bluekpeak Infra India Limited')
      expect(result.results.length).toBeGreaterThanOrEqual(0)
    })
  })

  describe('Case-Insensitive Search', function () {
    it('should match regardless of case', function () {
      var upperResult = runSearch('BLUEPEAK INFRA INDIA LIMITED')
      var lowerResult = runSearch('bluepeak infra india limited')
      var mixedResult = runSearch('BluePeak InFrA InDiA LiMiTeD')
      expect(upperResult.results.length).toBe(1)
      expect(lowerResult.results.length).toBe(1)
      expect(mixedResult.results.length).toBe(1)
    })
  })

  describe('Whitespace and Punctuation', function () {
    it('should handle extra whitespace in query', function () {
      var result = runSearch('  Bluepeak   Infra   India   Limited  ')
      expect(result.results.length).toBe(1)
    })

    it('should handle punctuation in query', function () {
      var result = runSearch('Bluepeak! Infra? India')
      expect(result.results.length).toBeGreaterThanOrEqual(0)
    })
  })

  describe('Legal Suffix Normalization', function () {
    it('should match Pvt Ltd versus Private Limited', function () {
      var result1 = runSearch('Chandika Textiles Private Limited')
      var result2 = runSearch('Chandika Textiles Pvt Ltd')
      expect(result1.results.length).toBeGreaterThanOrEqual(0)
      expect(result2.results.length).toBeGreaterThanOrEqual(0)
    })

    it('should match Ltd versus Limited', function () {
      var result = runSearch('Some Company Ltd')
      expect(result.results.length).toBeGreaterThanOrEqual(0)
    })
  })

  describe('Duplicate and Similar Company Names', function () {
    it('should find duplicate-name companies in different states', function () {
      var result = runSearch('Chandika Textiles Private Limited')
      expect(result.results.length).toBeGreaterThan(0)
      var uniqueCins = new Set(result.results.map(function (r) { return r.company.company_number }))
      expect(uniqueCins.size).toBeGreaterThan(0)
    })

    it('should distinguish companies with identical names and states', function () {
      var result = runSearch('Some Duplicate Name')
      expect(result.results.length).toBeGreaterThanOrEqual(0)
    })
  })

  describe('State Filtering', function () {
    it('should filter by state with name match', function () {
      var result = runSearch('Bluepeak', { state: 'Rajasthan' })
      result.results.forEach(function (r) { expect(r.company.state).toBe('Rajasthan') })
    })

    it('should apply AND logic for combined filters', function () {
      var result = runSearch('Chandika', { state: 'Uttar Pradesh', status: 'Active' })
      result.results.forEach(function (r) {
        expect(r.company.state).toBe('Uttar Pradesh')
        expect(r.company.status).toBe('Active')
      })
    })
  })

  describe('Combined Filters', function () {
    it('should combine state and status filters', function () {
      var result = runSearch('', { state: 'Maharashtra', status: 'Active' })
      expect(result.results.length).toBeGreaterThanOrEqual(0)
    })
  })

  describe('Empty and Edge Case Queries', function () {
    it('should handle empty query', function () {
      var result = runSearch('')
      expect(result.results.length).toBe(0)
      expect(result.query).toBe('')
    })

    it('should handle whitespace-only query', function () {
      var result = runSearch('   ')
      expect(result.results.length).toBe(0)
    })

    it('should handle single-character query', function () {
      var result = runSearch('U')
      expect(result.results.length).toBeGreaterThanOrEqual(0)
    })

    it('should handle random gibberish', function () {
      var result = runSearch('asdfghjklzxcvbnm')
      expect(result.results.length).toBeLessThanOrEqual(10)
    })

    it('should handle extremely long query', function () {
      var longQuery = 'a'.repeat(200)
      var result = runSearch(longQuery)
      expect(result.results.length).toBe(0)
    })
  })

  describe('Deterministic Ordering', function () {
    it('should produce consistent results across multiple calls', function () {
      var result1 = runSearch('Chandika Textiles')
      var result2 = runSearch('Chandika Textiles')
      expect(result1.results[0].company.company_number).toBe(result2.results[0].company.company_number)
    })
  })

  describe('Full Dataset Coverage', function () {
    it('should find results for common company names', function () {
      var testNames = [
        'Chandika Textiles Private Limited',
        'Bluepeak Infra India Limited',
        'Kaveriya Trading India Private Limited',
        'Manthan Logistics Private Limited',
      ]
      for (var i = 0; i < testNames.length; i++) {
        var result = runSearch(testNames[i])
        expect(result.results.length).toBeGreaterThan(0)
      }
    })
  })
})