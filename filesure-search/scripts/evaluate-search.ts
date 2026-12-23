/**
 * Phase 2 Search Relevance Evaluation & Algorithm Comparison
 * Evaluates the current custom search engine (src/search/useSearch.ts)
 * against Fuse.js using 38 predefined factual queries from companies.csv
 * plus 3 false-positive/noise probes.
 *
 * Expected company numbers were derived from companies.csv BEFORE running
 * this evaluation and must NOT be modified after observing results.
 *
 * Run from filesure-search/:
 *   node scripts/evaluate-search.ts
 */

import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { performance } from 'node:perf_hooks'
import Fuse from 'fuse.js'
import { parseCsvContent } from '../src/data/csvUtils.ts'
import { performSearch } from '../src/search/useSearch.ts'
import type { Company } from '../src/types/company.ts'

interface EvalCase {
  id: string
  category: string
  query: string
  expectedCins: string[]
  kind: 'unambiguous' | 'multi'
  note?: string
}

// Locked evaluation set (38 queries derived directly from companies.csv)
const EVAL_CASES: EvalCase[] = [
  // Category A: Exact Company Numbers (5 - unambiguous)
  { id: 'A1', category: 'Exact CIN', query: 'U63241UP2023PTC100000', expectedCins: ['U63241UP2023PTC100000'], kind: 'unambiguous' },
  { id: 'A2', category: 'Exact CIN', query: 'u26441rj1988plc100137', expectedCins: ['U26441RJ1988PLC100137'], kind: 'unambiguous', note: 'lowercase' },
  { id: 'A3', category: 'Exact CIN', query: 'U91543WB1991PTC100411', expectedCins: ['U91543WB1991PTC100411'], kind: 'unambiguous' },
  { id: 'A4', category: 'Exact CIN', query: 'U75355DL2019PLC103562', expectedCins: ['U75355DL2019PLC103562'], kind: 'unambiguous' },
  { id: 'A5', category: 'Exact CIN', query: '  U87474KA2021PLC101918  ', expectedCins: ['U87474KA2021PLC101918'], kind: 'unambiguous', note: 'leading/trailing whitespace' },

  // Category B: Company Number Typos (4 - unambiguous)
  { id: 'B1', category: 'CIN Typo', query: 'U63241UP2023PTC100001', expectedCins: ['U63241UP2023PTC100000'], kind: 'unambiguous', note: '1-char substitution at end' },
  { id: 'B2', category: 'CIN Typo', query: 'U26441RJ1988PLC10013', expectedCins: ['U26441RJ1988PLC100137'], kind: 'unambiguous', note: '1-char deletion at end' },
  { id: 'B3', category: 'CIN Typo', query: '63241UP2023PTC100000', expectedCins: ['U63241UP2023PTC100000'], kind: 'unambiguous', note: '1-char deletion at start' },
  { id: 'B4', category: 'CIN Typo', query: 'U26441JR1988PLC100137', expectedCins: ['U26441RJ1988PLC100137'], kind: 'unambiguous', note: 'transposition RJ->JR' },

  // Category C: Exact Registered Current Names (6 - unambiguous)
  { id: 'C1', category: 'Exact Name', query: 'Bluepeak Infra India Limited', expectedCins: ['U26441RJ1988PLC100137'], kind: 'unambiguous' },
  { id: 'C2', category: 'Exact Name', query: 'kaveriya trading india private limited', expectedCins: ['U63583TN2003PTC100274'], kind: 'unambiguous', note: 'lowercase' },
  { id: 'C3', category: 'Exact Name', query: '  Manthan Steels India Limited  ', expectedCins: ['U87474KA2021PLC101918'], kind: 'unambiguous', note: 'extra whitespace' },
  { id: 'C4', category: 'Exact Name', query: 'Harbourly Software India Private Limited', expectedCins: ['U34882MH2008PTC103151'], kind: 'unambiguous' },
  { id: 'C5', category: 'Exact Name', query: 'Westbrooke Steels Limited', expectedCins: ['U21546KA2008PLC103425'], kind: 'unambiguous' },
  { id: 'C6', category: 'Exact Name', query: 'Girnar Infra (India) Limited', expectedCins: ['U75355DL2019PLC103562'], kind: 'unambiguous', note: 'parentheses in name' },

  // Category D: Exact Former Names (5 - unambiguous, not colliding with current names)
  { id: 'D1', category: 'Exact Former Name', query: 'Everline Foods Pvt Ltd', expectedCins: ['U91543WB1991PTC100411'], kind: 'unambiguous' },
  { id: 'D2', category: 'Exact Former Name', query: 'Udayan Electricals Limited', expectedCins: ['U99973WB1988PLC103699'], kind: 'unambiguous' },
  { id: 'D3', category: 'Exact Former Name', query: 'Parvatiya Logistics Pvt Ltd', expectedCins: ['U33639UP1993PTC111097'], kind: 'unambiguous' },
  { id: 'D4', category: 'Exact Former Name', query: 'Lotusfield Packaging Limited', expectedCins: ['U69598RJ2010PLC116577'], kind: 'unambiguous' },
  { id: 'D5', category: 'Exact Former Name', query: 'Rangoliya Chemicals Pvt Ltd', expectedCins: ['U99924WB1995PTC116988'], kind: 'unambiguous' },

  // Category E: Misspelled Current Names (6 - unambiguous)
  { id: 'E1', category: 'Misspelled Name', query: 'luepeak Infra India Limited', expectedCins: ['U26441RJ1988PLC100137'], kind: 'unambiguous', note: 'leading deletion' },
  { id: 'E2', category: 'Misspelled Name', query: 'Bluekpeak Infra India Limited', expectedCins: ['U26441RJ1988PLC100137'], kind: 'unambiguous', note: '1-char insertion' },
  { id: 'E3', category: 'Misspelled Name', query: 'Zephyrs Logistics Private Limited', expectedCins: ['U43191KA2020PTC101644'], kind: 'unambiguous', note: '1-char deletion' },
  { id: 'E4', category: 'Misspelled Name', query: 'Westbroooke Steels Limited', expectedCins: ['U21546KA2008PLC103425'], kind: 'unambiguous', note: '1-char insertion' },
  { id: 'E5', category: 'Misspelled Name', query: 'Manthan Steles India Limited', expectedCins: ['U87474KA2021PLC101918'], kind: 'unambiguous', note: 'transposition ee->le' },
  { id: 'E6', category: 'Misspelled Name', query: 'Harbourly Softwre India Private Limited', expectedCins: ['U34882MH2008PTC103151'], kind: 'unambiguous', note: '1-char deletion' },

  // Category F: Misspelled Former Names (4 - unambiguous)
  { id: 'F1', category: 'Misspelled Former Name', query: 'Everlne Foods Pvt Ltd', expectedCins: ['U91543WB1991PTC100411'], kind: 'unambiguous', note: '1-char deletion' },
  { id: 'F2', category: 'Misspelled Former Name', query: 'Evreline Foods Pvt Ltd', expectedCins: ['U91543WB1991PTC100411'], kind: 'unambiguous', note: 'transposition' },
  { id: 'F3', category: 'Misspelled Former Name', query: 'Udayan Electrcals Limited', expectedCins: ['U99973WB1988PLC103699'], kind: 'unambiguous', note: '1-char deletion' },
  { id: 'F4', category: 'Misspelled Former Name', query: 'Lotusfeild Packaging Limited', expectedCins: ['U69598RJ2010PLC116577'], kind: 'unambiguous', note: 'transposition' },

  // Category G: Partial Names (3)
  { id: 'G1', category: 'Partial Name', query: 'Zephyrus Logistics', expectedCins: ['U43191KA2020PTC101644'], kind: 'unambiguous' },
  { id: 'G2', category: 'Partial Name', query: 'Harbourly Software', expectedCins: ['U34882MH2008PTC103151'], kind: 'unambiguous' },
  { id: 'G3', category: 'Partial Name', query: 'Bluepeak Infra India', expectedCins: ['U26441RJ1988PLC100137', 'U20298TN2003PTC150690'], kind: 'multi', note: 'suffix omitted' },

  // Category H: Duplicate Names (4 - multi)
  {
    id: 'H1',
    category: 'Duplicate Name',
    query: 'Manthan Logistics Private Limited',
    expectedCins: ['U16488TG1997PTC100685', 'U41667KA1994PTC104110', 'U36240MH2012PTC125756', 'U10578RJ2006PTC147813', 'U98736TG2000PTC157129'],
    kind: 'multi',
  },
  {
    id: 'H2',
    category: 'Duplicate Name',
    query: 'Kaveriya Trading Private Limited',
    expectedCins: ['U34950MH2019PTC101370', 'U50182KA1985PTC129592', 'U36548UP1993PTC155348', 'U66002MH2011PTC161650', 'U80190KA2024PTC165760'],
    kind: 'multi',
  },
  {
    id: 'H3',
    category: 'Duplicate Name',
    query: 'Chandika Textiles Private Limited',
    expectedCins: ['U63241UP2023PTC100000', 'U64234WB1998PTC181515', 'U48131KA2018PTC181652'],
    kind: 'multi',
  },
  {
    id: 'H4',
    category: 'Duplicate Name',
    query: 'Devgiri Chemicals Private Limited',
    expectedCins: ['U53599GJ2003PTC105617', 'U52469TN2007PTC116303', 'U97758MH2006PTC122331', 'U99128UP1986PTC150553', 'U82121TN2018PTC174117'],
    kind: 'multi',
  },

  // Category I: Former/Current Name Collision (1 - multi)
  {
    id: 'I1',
    category: 'Name Collision',
    query: 'Udayan Healthcare Limited',
    expectedCins: ['U42279DL2015PLC104384', 'U36867UP2001PLC136990', 'U86586MH2014PLC102740'],
    kind: 'multi',
    note: '2 current + 1 former name match',
  },
]

const NOISE_PROBES = [
  'NonExistent Company',
  'asdfghjklzxcvbnm',
  'Quantum Blockchain LLP',
]

interface EvalSummary {
  name: string
  top1Hits: number
  top5Hits: number
  unambiguousTotal: number
  multiFound: number
  multiExpected: number
  multiPerfectCases: number
  multiTotalCases: number
  failedCases: Array<{
    id: string
    category: string
    query: string
    expected: string[]
    actualTop5: string[]
    actualCount: number
    reason: string
  }>
  noiseResults: Array<{ query: string; count: number; top3: string[] }>
  avgMs: number
  indexBuildMs: number
}

function evaluateEngine(
  name: string,
  companies: Company[],
  indexBuildMs: number,
  searchFn: (query: string) => string[]
): EvalSummary {
  let top1Hits = 0
  let top5Hits = 0
  let unambiguousTotal = 0
  let multiFound = 0
  let multiExpected = 0
  let multiPerfectCases = 0
  let multiTotalCases = 0
  const failedCases: EvalSummary['failedCases'] = []

  // Warm-up
  for (let w = 0; w < 5; w++) {
    searchFn(EVAL_CASES[w].query)
  }

  const start = performance.now()
  for (const tc of EVAL_CASES) {
    const actualCins = searchFn(tc.query)
    if (tc.kind === 'unambiguous') {
      unambiguousTotal++
      const target = tc.expectedCins[0]
      const hit1 = actualCins[0] === target
      const hit5 = actualCins.slice(0, 5).includes(target)
      if (hit1) top1Hits++
      if (hit5) top5Hits++
      if (!hit1) {
        failedCases.push({
          id: tc.id,
          category: tc.category,
          query: tc.query,
          expected: tc.expectedCins,
          actualTop5: actualCins.slice(0, 5),
          actualCount: actualCins.length,
          reason: hit5 ? `Target ranked #${actualCins.indexOf(target) + 1} (in top-5)` : (actualCins.includes(target) ? `Target ranked #${actualCins.indexOf(target) + 1}` : 'Target missing'),
        })
      }
    } else {
      multiTotalCases++
      multiExpected += tc.expectedCins.length
      const actualSet = new Set(actualCins)
      const matched = tc.expectedCins.filter((c) => actualSet.has(c))
      multiFound += matched.length
      if (matched.length === tc.expectedCins.length) {
        multiPerfectCases++
      } else {
        const missing = tc.expectedCins.filter((c) => !actualSet.has(c))
        failedCases.push({
          id: tc.id,
          category: tc.category,
          query: tc.query,
          expected: tc.expectedCins,
          actualTop5: actualCins.slice(0, 5),
          actualCount: actualCins.length,
          reason: `Recall ${matched.length}/${tc.expectedCins.length}; missing: ${missing.join(', ')}`,
        })
      }
    }
  }
  const elapsed = performance.now() - start

  const noiseResults = NOISE_PROBES.map((q) => {
    const res = searchFn(q)
    return { query: q, count: res.length, top3: res.slice(0, 3) }
  })

  void companies

  return {
    name,
    top1Hits,
    top5Hits,
    unambiguousTotal,
    multiFound,
    multiExpected,
    multiPerfectCases,
    multiTotalCases,
    failedCases,
    noiseResults,
    avgMs: elapsed / EVAL_CASES.length,
    indexBuildMs,
  }
}

function printSummary(s: EvalSummary): void {
  const top1Pct = ((s.top1Hits / s.unambiguousTotal) * 100).toFixed(1)
  const top5Pct = ((s.top5Hits / s.unambiguousTotal) * 100).toFixed(1)
  const recallPct = ((s.multiFound / s.multiExpected) * 100).toFixed(1)
  const totalFp = s.noiseResults.reduce((acc, r) => acc + r.count, 0)

  console.log(`\n=== ${s.name} ===`)
  console.log(`Index build time:           ${s.indexBuildMs.toFixed(3)} ms`)
  console.log(`Avg eval query latency:     ${s.avgMs.toFixed(3)} ms`)
  console.log(`Top-1 accuracy (unambig):   ${s.top1Hits}/${s.unambiguousTotal} (${top1Pct}%)`)
  console.log(`Top-5 accuracy (unambig):   ${s.top5Hits}/${s.unambiguousTotal} (${top5Pct}%)`)
  console.log(`Multi/duplicate recall:     ${s.multiFound}/${s.multiExpected} (${recallPct}%) [${s.multiPerfectCases}/${s.multiTotalCases} full-recall cases]`)
  console.log(`Noise/false-positive total: ${totalFp}`)
  for (const nr of s.noiseResults) {
    console.log(`  - "${nr.query}" -> ${nr.count} result(s)${nr.top3.length ? ` [${nr.top3.join(', ')}]` : ''}`)
  }
  console.log(`Failed / non-Top-1 cases (${s.failedCases.length}):`)
  for (const fc of s.failedCases) {
    console.log(`  - [${fc.id} ${fc.category}] "${fc.query}" | ${fc.reason} | expected=${fc.expected.join(',')} | actualTop5=${fc.actualTop5.join(',')} (total=${fc.actualCount})`)
  }
}

function main(): void {
  const csvPath = path.resolve(process.cwd(), 'public', 'data', 'companies.csv')
  const csvText = fs.readFileSync(csvPath, 'utf8')
  const companies = parseCsvContent(csvText)

  console.log(`Dataset: ${csvPath} (${companies.length} records)`)
  console.log(`Environment: Node ${process.version}, ${os.platform()} ${os.arch()}, ${os.cpus()[0]?.model ?? 'unknown CPU'}`)
  console.log(`Evaluation cases: ${EVAL_CASES.length} (${EVAL_CASES.filter((c) => c.kind === 'unambiguous').length} unambiguous, ${EVAL_CASES.filter((c) => c.kind === 'multi').length} multi/duplicate/collision)`)

  // 1. Current custom search engine
  const customSummary = evaluateEngine(
    'Hybrid performSearch (src/search/useSearch.ts: exact + Fuse.js)',
    companies,
    0,
    (q) => performSearch(companies, q, {}).results.map((r) => r.company.company_number)
  )

  // 2. Isolated Fuse.js comparison (weighted keys, standard configuration)
  const fuseInitStart = performance.now()
  const fuse = new Fuse(companies, {
    keys: [
      { name: 'company_number', weight: 3 },
      { name: 'name', weight: 2 },
      { name: 'old_name', weight: 1.5 },
    ],
    threshold: 0.35,
    ignoreLocation: true,
    includeScore: true,
    minMatchCharLength: 2,
  })
  const fuseInitMs = performance.now() - fuseInitStart

  const fuseSummary = evaluateEngine(
    'Fuse.js (threshold=0.35, weighted keys: company_number/name/old_name)',
    companies,
    fuseInitMs,
    (q) => {
      const trimmed = q.trim()
      if (!trimmed) return []
      return fuse.search(trimmed).map((r) => r.item.company_number)
    }
  )

  printSummary(customSummary)
  printSummary(fuseSummary)
}

main()
