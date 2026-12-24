import { describe, it, expect, beforeAll } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { parseCsvContent } from '../../data/csvUtils'
import { performSearch } from '../useSearch'
import type { Company } from '../../types/company'

let companies: Company[] = []

beforeAll(() => {
  const csvPath = path.resolve(process.cwd(), 'public', 'data', 'companies.csv')
  const csvText = fs.readFileSync(csvPath, 'utf8')
  companies = parseCsvContent(csvText)
  expect(companies.length).toBe(600)
})

describe('Phase 2 Regression Coverage', () => {
  describe('Filter-only searches', () => {
    it('returns all companies in selected state when query is empty', () => {
      const expected = companies.filter((c) => c.state === 'Maharashtra')
      const result = performSearch(companies, '', { state: 'Maharashtra' })
      expect(result.results.length).toBe(expected.length)
      expect(result.results.length).toBeGreaterThan(0)
      expect(result.results.every((r) => r.company.state === 'Maharashtra')).toBe(true)
      expect(result.results.every((r) => r.matchType === 'filter_only')).toBe(true)
    })

    it('returns all companies with selected status when query is whitespace', () => {
      const expected = companies.filter((c) => c.status === 'Under Liquidation')
      const result = performSearch(companies, '   ', { status: 'Under Liquidation' })
      expect(result.results.length).toBe(expected.length)
      expect(result.results.length).toBeGreaterThan(0)
      expect(result.results.every((r) => r.company.status === 'Under Liquidation')).toBe(true)
    })

    it('applies AND logic for combined state and status filter-only search', () => {
      const expected = companies.filter((c) => c.state === 'Maharashtra' && c.status === 'Active')
      const result = performSearch(companies, '', { state: 'Maharashtra', status: 'Active' })
      expect(result.results.length).toBe(expected.length)
      expect(result.results.length).toBeGreaterThan(0)
      expect(result.results.every((r) => r.company.state === 'Maharashtra' && r.company.status === 'Active')).toBe(true)
    })

    it('returns empty results when exact match exists only outside selected state', () => {
      const result = performSearch(companies, 'Bluepeak Infra India Limited', { state: 'Karnataka' })
      expect(result.results.length).toBe(0)
    })

    it('returns empty results when exact match exists only outside selected status', () => {
      const result = performSearch(companies, 'Bluepeak Infra India Limited', { status: 'Strike Off' })
      expect(result.results.length).toBe(0)
    })
  })

  describe('Misspelled current and former names', () => {
    it('ranks target #1 for leading-character deletion', () => {
      const result = performSearch(companies, 'luepeak Infra India Limited', {})
      expect(result.results.length).toBeGreaterThan(0)
      expect(result.results[0].company.company_number).toBe('U26441RJ1988PLC100137')
    })

    it('ranks target #1 for character insertion in current name', () => {
      const result = performSearch(companies, 'Bluekpeak Infra India Limited', {})
      expect(result.results.length).toBeGreaterThan(0)
      expect(result.results[0].company.company_number).toBe('U26441RJ1988PLC100137')
    })

    it('ranks target #1 for transposed characters in current name', () => {
      const result = performSearch(companies, 'Manthan Steles India Limited', {})
      expect(result.results.length).toBeGreaterThan(0)
      expect(result.results[0].company.company_number).toBe('U87474KA2021PLC101918')
    })

    it('finds misspelled former name (deletion)', () => {
      const result = performSearch(companies, 'Everlne Foods Pvt Ltd', {})
      expect(result.results.length).toBeGreaterThan(0)
      expect(result.results[0].company.company_number).toBe('U91543WB1991PTC100411')
    })

    it('finds misspelled former name (transposition)', () => {
      const result = performSearch(companies, 'Lotusfeild Packaging Limited', {})
      expect(result.results.length).toBeGreaterThan(0)
      expect(result.results[0].company.company_number).toBe('U69598RJ2010PLC116577')
    })
  })

  describe('Company number typo tolerance', () => {
    it('finds CIN with single-character substitution at end', () => {
      const result = performSearch(companies, 'U63241UP2023PTC100001', {})
      expect(result.results.length).toBeGreaterThan(0)
      expect(result.results[0].company.company_number).toBe('U63241UP2023PTC100000')
    })

    it('finds CIN with single-character deletion at start', () => {
      const result = performSearch(companies, '63241UP2023PTC100000', {})
      expect(result.results.length).toBeGreaterThan(0)
      expect(result.results[0].company.company_number).toBe('U63241UP2023PTC100000')
    })

    it('finds CIN with transposed characters', () => {
      const result = performSearch(companies, 'U26441JR1988PLC100137', {})
      expect(result.results.length).toBeGreaterThan(0)
      expect(result.results[0].company.company_number).toBe('U26441RJ1988PLC100137')
    })
  })

  describe('Punctuation, duplicates, collisions, and entity types', () => {
    it('matches exact registered name containing parentheses', () => {
      const result = performSearch(companies, 'Girnar Infra (India) Limited', {})
      expect(result.results.length).toBe(1)
      expect(result.results[0].company.company_number).toBe('U75355DL2019PLC103562')
      expect(result.results[0].matchType).toBe('exact_current_name')
    })

    it('preserves all distinct company numbers for duplicate names', () => {
      const result = performSearch(companies, 'Manthan Logistics Private Limited', {})
      const cins = result.results.map((r) => r.company.company_number)
      expect(new Set(cins).size).toBe(5)
      expect(cins).toHaveLength(5)
    })

    it('preserves both current and former name matches on collision', () => {
      const result = performSearch(companies, 'Udayan Healthcare Limited', {})
      const cins = new Set(result.results.map((r) => r.company.company_number))
      expect(cins.has('U42279DL2015PLC104384')).toBe(true)
      expect(cins.has('U36867UP2001PLC136990')).toBe(true)
      expect(cins.has('U86586MH2014PLC102740')).toBe(true)
    })

    it('keeps Private Limited and Limited exact names distinguishable', () => {
      const limitedResult = performSearch(companies, 'Bluepeak Infra India Limited', {})
      const pvtResult = performSearch(companies, 'Bluepeak Infra India Private Limited', {})
      expect(limitedResult.results).toHaveLength(1)
      expect(limitedResult.results[0].company.company_number).toBe('U26441RJ1988PLC100137')
      expect(pvtResult.results).toHaveLength(1)
      expect(pvtResult.results[0].company.company_number).toBe('U20298TN2003PTC150690')
    })

    it('returns no false positives for nonexistent LLP query', () => {
      const result = performSearch(companies, 'Quantum Blockchain LLP', {})
      expect(result.results).toHaveLength(0)
    })
  })
})
