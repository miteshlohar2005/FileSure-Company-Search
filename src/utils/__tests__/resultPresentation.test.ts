import { describe, it, expect, beforeAll } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { parseCsvContent } from '../../data/csvUtils'
import { performSearch } from '../../search/useSearch'
import type { SearchResultItem } from '../../search/useSearch'
import type { Company } from '../../types/company'
import {
  formatIncorporationDate,
  formatInrCurrency,
  getDuplicateSummaryMessage,
  getFriendlyExplanation,
  getHighlightSegments,
  shouldShowBestMatch,
} from '../resultPresentation'

function makeItem(company: Company, matchType: string): SearchResultItem {
  return {
    company,
    matchType,
    metadata: {
      matchType,
      matchedField: 'name',
      formerName: company.old_name,
      explanation: 'raw technical string',
    },
  }
}

const sampleA: Company = {
  company_number: 'U11111MH2020PTC100001',
  name: 'Alpha Infra Private Limited',
  old_name: 'Old Alpha Ventures Pvt Ltd',
  state: 'Maharashtra',
  incorporated: '2020-05-10',
  status: 'Active',
  paid_up_capital_inr: 14200000,
}

const sampleB: Company = {
  company_number: 'U22222KA2021PTC100002',
  name: 'Alpha Infra Private Limited',
  old_name: null,
  state: 'Karnataka',
  incorporated: '2021-08-15',
  status: 'Strike Off',
  paid_up_capital_inr: 500000,
}

const sampleC: Company = {
  company_number: 'U33333DL2019PLC100003',
  name: 'Beta Infra (India) Limited',
  old_name: null,
  state: 'Delhi',
  incorporated: '2019-01-20',
  status: 'Active',
  paid_up_capital_inr: 2500000,
}

let realCompanies: Company[] = []

beforeAll(() => {
  const csvPath = path.resolve(process.cwd(), 'public', 'data', 'companies.csv')
  realCompanies = parseCsvContent(fs.readFileSync(csvPath, 'utf8'))
})

describe('Phase 4 UX presentation helpers', () => {
  describe('shouldShowBestMatch', () => {
    it('highlights index 0 only for multi-result approximate matches', () => {
      const results = [makeItem(sampleA, 'fuzzy_name'), makeItem(sampleC, 'fuzzy_name')]
      expect(shouldShowBestMatch(results, 0)).toBe(true)
      expect(shouldShowBestMatch(results, 1)).toBe(false)
    })

    it('highlights index 0 for multi-result prefix matches', () => {
      const results = [makeItem(sampleA, 'prefix_token'), makeItem(sampleC, 'fuzzy_name')]
      expect(shouldShowBestMatch(results, 0)).toBe(true)
    })

    it('does not highlight when multiple exact matches exist', () => {
      const results = [
        makeItem(sampleA, 'exact_current_name'),
        makeItem(sampleB, 'exact_current_name'),
      ]
      expect(shouldShowBestMatch(results, 0)).toBe(false)
      expect(shouldShowBestMatch(results, 1)).toBe(false)
    })

    it('does not highlight a single result or filter-only results', () => {
      expect(shouldShowBestMatch([makeItem(sampleA, 'fuzzy_name')], 0)).toBe(false)
      expect(
        shouldShowBestMatch(
          [makeItem(sampleA, 'filter_only'), makeItem(sampleB, 'filter_only')],
          0
        )
      ).toBe(false)
    })
  })

  describe('getDuplicateSummaryMessage', () => {
    it('returns clear wording when all results share one registered name', () => {
      const search = performSearch(realCompanies, 'Manthan Logistics Private Limited', {})
      expect(search.results.length).toBe(5)
      expect(getDuplicateSummaryMessage(search.results)).toBe(
        '5 companies share this registered name.'
      )
    })

    it('returns accurate summary across multiple duplicate name groups', () => {
      const sampleD: Company = { ...sampleC, company_number: 'U44444DL2019PLC100004' }
      const sampleE: Company = { ...sampleC, company_number: 'U55555DL2019PLC100005' }
      const results = [
        makeItem(sampleA, 'fuzzy_name'),
        makeItem(sampleB, 'fuzzy_name'),
        makeItem(sampleC, 'fuzzy_name'),
        makeItem(sampleD, 'fuzzy_name'),
        makeItem(sampleE, 'fuzzy_name'),
      ]
      expect(getDuplicateSummaryMessage(results)).toBe(
        '5 companies share a registered name across 2 duplicate name groups.'
      )
    })

    it('returns null when no duplicate names exist', () => {
      expect(getDuplicateSummaryMessage([makeItem(sampleA, 'exact_current_name')])).toBeNull()
      expect(
        getDuplicateSummaryMessage([
          makeItem(sampleA, 'fuzzy_name'),
          makeItem(sampleC, 'fuzzy_name'),
        ])
      ).toBeNull()
    })
  })

  describe('getFriendlyExplanation', () => {
    it('returns plain-language explanations for each match type', () => {
      expect(getFriendlyExplanation(makeItem(sampleA, 'exact_company_number'), 'U111', {})).toBe(
        'Matches the exact company number (CIN).'
      )
      expect(getFriendlyExplanation(makeItem(sampleA, 'exact_current_name'), 'Alpha', {})).toBe(
        'Matches the registered company name.'
      )
      expect(
        getFriendlyExplanation(makeItem(sampleA, 'exact_former_name'), 'Old Alpha', {})
      ).toBe('Matches a former registered name.')
      expect(
        getFriendlyExplanation(makeItem(sampleA, 'filter_only'), '', {
          state: 'Maharashtra',
          status: 'Active',
        })
      ).toBe('Matches your filters (Maharashtra, Active).')
      expect(
        getFriendlyExplanation(makeItem(sampleA, 'fuzzy_name'), 'U11111MH2020PTC100002', {})
      ).toBe('Close match to the company number (CIN).')
      expect(
        getFriendlyExplanation(makeItem(sampleA, 'fuzzy_name'), '11111MH2020PTC100001', {})
      ).toBe('Close match to the company number (CIN).')
      expect(
        getFriendlyExplanation(makeItem(sampleA, 'fuzzy_name'), 'Old Alpha Ventures', {})
      ).toBe('Close match to the former registered name.')
    })
  })

  describe('getHighlightSegments', () => {
    it('highlights matched substring while preserving original casing', () => {
      expect(getHighlightSegments('Alpha Infra Private Limited', 'alpha infra')).toEqual([
        { text: 'Alpha Infra', matched: true },
        { text: ' Private Limited', matched: false },
      ])
    })

    it('highlights matching tokens across non-adjacent words', () => {
      expect(getHighlightSegments('Alpha Infra Private Limited', 'alpha limited')).toEqual([
        { text: 'Alpha', matched: true },
        { text: ' Infra Private ', matched: false },
        { text: 'Limited', matched: true },
      ])
    })

    it('handles regex special characters like parentheses safely', () => {
      expect(getHighlightSegments('Beta Infra (India) Limited', '(India)')).toEqual([
        { text: 'Beta Infra ', matched: false },
        { text: '(India)', matched: true },
        { text: ' Limited', matched: false },
      ])
    })

    it('does not highlight single-character or empty queries', () => {
      expect(getHighlightSegments('Alpha Infra', '')).toEqual([
        { text: 'Alpha Infra', matched: false },
      ])
      expect(getHighlightSegments('Alpha Infra', 'a')).toEqual([
        { text: 'Alpha Infra', matched: false },
      ])
    })

    it('avoids highlighting generic legal suffixes when ignoreLegalSuffixes is enabled', () => {
      expect(
        getHighlightSegments('Manthan Logistics Private Limited', 'Manthan Logistics Private Limited', {
          ignoreLegalSuffixes: true,
        })
      ).toEqual([
        { text: 'Manthan Logistics', matched: true },
        { text: ' Private Limited', matched: false },
      ])
      expect(
        getHighlightSegments('Alpha Infra Private Limited', 'alpha limited', {
          ignoreLegalSuffixes: true,
        })
      ).toEqual([
        { text: 'Alpha', matched: true },
        { text: ' Infra Private Limited', matched: false },
      ])
      // Still highlights when query consists only of a legal suffix
      expect(
        getHighlightSegments('Alpha Infra Limited', 'Limited', { ignoreLegalSuffixes: true })
      ).toEqual([
        { text: 'Alpha Infra ', matched: false },
        { text: 'Limited', matched: true },
      ])
    })
  })

  describe('formatting helpers', () => {
    it('formats paid-up capital in Indian currency notation', () => {
      expect(formatInrCurrency(14200000)).toBe('₹1,42,00,000')
    })

    it('formats ISO incorporation dates cleanly and preserves invalid inputs', () => {
      expect(formatIncorporationDate('2023-07-22')).toContain('2023')
      expect(formatIncorporationDate('not-a-date')).toBe('not-a-date')
    })
  })
})
