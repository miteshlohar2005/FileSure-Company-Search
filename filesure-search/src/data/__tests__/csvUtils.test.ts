import { describe, it, expect } from 'vitest'
import { parseCsvContent, computeStats } from '../../data/csvUtils'

const mockCsv = `company_number,name,old_name,state,incorporated,status,paid_up_capital_inr
U63241UP2023PTC100000,Chandika Textiles Private Limited,,Uttar Pradesh,2023-07-22,Strike Off,14200000
U26441RJ1988PLC100137,Bluepeak Infra India Limited,,Rajasthan,1988-03-18,Active,1500000
U91543WB1991PTC100411,Quillon Agro India Private Limited,Everline Foods Pvt Ltd,West Bengal,1991-10-04,Active,47400000
U16488TG1997PTC100685,Manthan Logistics Private Limited,Harbourly Electricals Private Limited,Telangana,1997-10-23,Active,42900000
U17981RJ2009PTC100822,Sahyadriya Healthcare Private Limited,,Rajasthan,2009-04-28,Amalgamated,34000000
`

describe('CSV Parsing', () => {
  describe('parseCsvContent', () => {
    it('should parse valid CSV rows into Company interfaces', () => {
      const companies = parseCsvContent(mockCsv)

      expect(companies).toHaveLength(5)
      expect(companies[0].company_number).toBe('U63241UP2023PTC100000')
      expect(companies[0].name).toBe('Chandika Textiles Private Limited')
      expect(companies[0].old_name).toBeNull()
      expect(companies[0].state).toBe('Uttar Pradesh')
      expect(companies[0].status).toBe('Strike Off')
      expect(companies[0].paid_up_capital_inr).toBe(14200000)

      // Test old name handling
      expect(companies[3].old_name).toBe('Harbourly Electricals Private Limited')
    })

    it('should handle missing old names as null', () => {
      const companies = parseCsvContent(mockCsv)

      expect(companies[0].old_name).toBeNull()
      expect(companies[1].old_name).toBeNull()
      // Companies with old names should have them populated
      expect(companies[3].old_name).not.toBeNull()
    })

    it('should parse numeric capital values', () => {
      const companies = parseCsvContent(mockCsv)

      expect(companies[0].paid_up_capital_inr).toBe(14200000)
      expect(companies[1].paid_up_capital_inr).toBe(1500000)
      expect(companies[2].paid_up_capital_inr).toBe(47400000)
    })

    it('should skip malformed rows', () => {
      const csvWithMalformed = `company_number,name,old_name,state,incorporated,status,paid_up_capital_inr
U63241UP2023PTC100000,Chandika Textiles Private Limited,,Uttar Pradesh,2023-07-22,Strike Off,14200000
malformed-row-with-few-columns
U26441RJ1988PLC100137,Bluepeak Infra India Limited,,Rajasthan,1988-03-18,Active,1500000
`
      const companies = parseCsvContent(csvWithMalformed)

      // malformed row should be skipped, valid rows kept
      expect(companies).toHaveLength(2)
    })

    it('should skip rows with missing company_number', () => {
      const csvWithMissing = `company_number,name,old_name,state,incorporated,status,paid_up_capital_inr
,Chandika Textiles Private Limited,,Uttar Pradesh,2023-07-22,Strike Off,14200000
U26441RJ1988PLC100137,Bluepeak Infra India Limited,,Rajasthan,1988-03-18,Active,1500000
`
      const companies = parseCsvContent(csvWithMissing)

      expect(companies).toHaveLength(1)
    })
  })

  describe('computeStats', () => {
    it('should compute correct dataset statistics', () => {
      const companies = parseCsvContent(mockCsv)
      const stats = computeStats(companies)

      expect(stats.totalRecords).toBe(5)
      expect(stats.uniqueCompanyNumbers).toBe(5)
      expect(stats.uniqueNames).toBe(5)
      expect(stats.recordsWithOldName).toBe(2)
      expect(stats.recordsWithoutOldName).toBe(3)
      expect(stats.statesCount).toBeGreaterThan(0)
      expect(stats.statusesCount).toBeGreaterThan(0)
    })

    it('should count unique names correctly with duplicates', () => {
      const csv = `company_number,name,old_name,state,incorporated,status,paid_up_capital_inr
U1,Company A,,State1,2020-01-01,Active,1000000
U2,Company A,,State2,2020-01-01,Active,2000000
U3,Company B,,State3,2020-01-01,Active,3000000
`
      const companies = parseCsvContent(csv)
      const stats = computeStats(companies)

      expect(stats.totalRecords).toBe(3)
      expect(stats.uniqueNames).toBe(2) // Company A appears twice
    })

    it('should handle empty company list', () => {
      const companies = parseCsvContent('')
      const stats = computeStats(companies)

      expect(stats.totalRecords).toBe(0)
      expect(stats.uniqueCompanyNumbers).toBe(0)
      expect(stats.uniqueNames).toBe(0)
      expect(stats.recordsWithOldName).toBe(0)
      expect(stats.recordsWithoutOldName).toBe(0)
    })
  })
})
