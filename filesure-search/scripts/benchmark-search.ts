/**
 * Phase 2 Search Performance Benchmark
 * Measures actual search latency against all 600 records in companies.csv
 * using performance.now() with warm-up and multiple iterations.
 *
 * Run from filesure-search/:
 *   node scripts/benchmark-search.ts
 */

import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { performance } from 'node:perf_hooks'
import Fuse from 'fuse.js'
import { parseCsvContent } from '../src/data/csvUtils.ts'
import { performSearch } from '../src/search/useSearch.ts'

const BENCHMARK_QUERIES = [
  'U63241UP2023PTC100000',
  'u26441rj1988plc100137',
  'U63241UP2023PTC100001',
  'Bluepeak Infra India Limited',
  'Everline Foods Pvt Ltd',
  'Manthan Logistics Private Limited',
  'Kaveriya Trading Private Limited',
  'Chandika Textiles Private Limited',
  'Devgiri Chemicals Private Limited',
  'Zephyrus Logistics',
  'Bluekpeak Infra India Limited',
  'Evreline Foods Pvt Ltd',
  'Girnar Infra (India) Limited',
  'NonExistent Company',
  'asdfghjklzxcvbnm',
]

const WARMUP_RUNS = 20
const ITERATIONS = 100

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0
  const idx = Math.ceil((p / 100) * sorted.length) - 1
  return sorted[Math.max(0, Math.min(sorted.length - 1, idx))]
}

function summarize(label: string, samples: number[], prepMs: number): void {
  const sorted = [...samples].sort((a, b) => a - b)
  const sum = sorted.reduce((a, b) => a + b, 0)
  const avg = sum / sorted.length
  const med = percentile(sorted, 50)
  const p95 = percentile(sorted, 95)
  const max = sorted[sorted.length - 1]
  const min = sorted[0]

  console.log(`\n=== ${label} ===`)
  console.log(`Preparation / index time: ${prepMs.toFixed(3)} ms`)
  console.log(`Measured executions:      ${samples.length} (${BENCHMARK_QUERIES.length} queries x ${ITERATIONS} iterations)`)
  console.log(`Min:                      ${min.toFixed(4)} ms`)
  console.log(`Average:                  ${avg.toFixed(4)} ms`)
  console.log(`Median (P50):             ${med.toFixed(4)} ms`)
  console.log(`P95:                      ${p95.toFixed(4)} ms`)
  console.log(`Max:                      ${max.toFixed(4)} ms`)
}

function main(): void {
  const csvPath = path.resolve(process.cwd(), 'public', 'data', 'companies.csv')
  const parseStart = performance.now()
  const csvText = fs.readFileSync(csvPath, 'utf8')
  const companies = parseCsvContent(csvText)
  const parseMs = performance.now() - parseStart

  console.log('Phase 2 Search Performance Benchmark')
  console.log(`Dataset:     ${companies.length} company records (${csvPath})`)
  console.log(`CSV read+parse time: ${parseMs.toFixed(3)} ms`)
  console.log(`Environment: Node ${process.version}, ${os.platform()} ${os.arch()}`)
  console.log(`CPU:         ${os.cpus()[0]?.model ?? 'unknown'} (${os.cpus().length} logical cores)`)
  console.log(`Memory:      ${(os.totalmem() / 1024 / 1024 / 1024).toFixed(1)} GB`)
  console.log(`Methodology: ${WARMUP_RUNS} warm-up passes, then ${ITERATIONS} timed iterations over ${BENCHMARK_QUERIES.length} queries using performance.now()`)

  // 1. Custom performSearch (no separate index build step)
  for (let w = 0; w < WARMUP_RUNS; w++) {
    for (const q of BENCHMARK_QUERIES) {
      performSearch(companies, q, {})
    }
  }
  const customSamples: number[] = []
  for (let i = 0; i < ITERATIONS; i++) {
    for (const q of BENCHMARK_QUERIES) {
      const t0 = performance.now()
      performSearch(companies, q, {})
      customSamples.push(performance.now() - t0)
    }
  }
  summarize('Hybrid performSearch (exact short-circuit + cached Fuse.js)', customSamples, 0)

  // 2. Fuse.js (with prebuilt index)
  const fusePrepStart = performance.now()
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
  const fusePrepMs = performance.now() - fusePrepStart

  for (let w = 0; w < WARMUP_RUNS; w++) {
    for (const q of BENCHMARK_QUERIES) {
      fuse.search(q)
    }
  }
  const fuseSamples: number[] = []
  for (let i = 0; i < ITERATIONS; i++) {
    for (const q of BENCHMARK_QUERIES) {
      const t0 = performance.now()
      fuse.search(q)
      fuseSamples.push(performance.now() - t0)
    }
  }
  summarize('Fuse.js (prebuilt index, threshold=0.35)', fuseSamples, fusePrepMs)
}

main()
