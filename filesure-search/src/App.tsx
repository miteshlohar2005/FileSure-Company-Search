import { useState, useEffect, useMemo } from 'react'
import {
  Building2,
  Hash,
  History,
  Sparkles,
  SearchX,
  AlertCircle,
  Loader2,
  ArrowRight,
  RotateCcw,
} from 'lucide-react'
import { performSearch } from './search/useSearch'
import type { SearchFilters, SearchResultItem } from './search/useSearch'
import type { Company, DatasetStats } from './types/company'
import { parseCsvContent, computeStats } from './data/csvUtils'
import { Header } from './components/Header'
import { SearchBar } from './components/SearchBar'
import { CompanyCard } from './components/CompanyCard'

interface ExampleQuery {
  label: string
  query: string
  category: string
}

const EXAMPLE_QUERIES: ExampleQuery[] = [
  {
    label: 'Bluepeak Infra India Limited',
    query: 'Bluepeak Infra India Limited',
    category: 'Exact name',
  },
  {
    label: 'Manthan Logistics Private Limited',
    query: 'Manthan Logistics Private Limited',
    category: 'Duplicate name',
  },
  {
    label: 'Everline Foods Pvt Ltd',
    query: 'Everline Foods Pvt Ltd',
    category: 'Former name',
  },
  {
    label: 'U63241UP2023PTC100000',
    query: 'U63241UP2023PTC100000',
    category: 'Exact CIN',
  },
  {
    label: 'Bluekpeak Infra India Limited',
    query: 'Bluekpeak Infra India Limited',
    category: 'Typo tolerance',
  },
]

function App() {
  const [query, setQuery] = useState('')
  const [filters, setFilters] = useState<SearchFilters>({})
  const [allCompanies, setAllCompanies] = useState<Company[]>([])
  const [results, setResults] = useState<SearchResultItem[]>([])
  const [stats, setStats] = useState<DatasetStats | null>(null)
  const [hasSearched, setHasSearched] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    fetch('/data/companies.csv')
      .then((res) => {
        if (!res.ok) throw new Error(`Failed to load CSV (${res.status} ${res.statusText})`)
        return res.text()
      })
      .then((csvText) => {
        if (cancelled) return
        setAllCompanies(parseCsvContent(csvText))
        setLoadError(null)
      })
      .catch((err: unknown) => {
        if (cancelled) return
        const message = err instanceof Error ? err.message : 'Unable to load company dataset.'
        console.error('Failed to load companies:', err)
        setLoadError(message)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const datasetStats = useMemo(() => computeStats(allCompanies), [allCompanies])

  const availableStates = useMemo(
    () => [...new Set(allCompanies.map((c) => c.state))].sort((a, b) => a.localeCompare(b)),
    [allCompanies]
  )

  const availableStatuses = useMemo(
    () => [...new Set(allCompanies.map((c) => c.status))].sort((a, b) => a.localeCompare(b)),
    [allCompanies]
  )

  const duplicateLookup = useMemo(() => {
    const totals = new Map<string, number>()
    for (const item of results) {
      totals.set(item.company.name, (totals.get(item.company.name) ?? 0) + 1)
    }
    const seen = new Map<string, number>()
    const lookup = new Map<string, { index: number; total: number }>()
    for (const item of results) {
      const total = totals.get(item.company.name) ?? 0
      if (total > 1) {
        const nextIndex = (seen.get(item.company.name) ?? 0) + 1
        seen.set(item.company.name, nextIndex)
        lookup.set(item.company.company_number, { index: nextIndex, total })
      }
    }
    return lookup
  }, [results])

  function executeSearch(nextQuery: string, nextFilters: SearchFilters) {
    const trimmed = nextQuery.trim()
    const hasActiveFilters = Boolean(nextFilters.state || nextFilters.status)
    if (!trimmed && !hasActiveFilters) {
      setHasSearched(false)
      setResults([])
      setStats(null)
      return
    }
    const outcome = performSearch(allCompanies, trimmed, nextFilters)
    setResults(outcome.results)
    setStats(outcome.stats)
    setHasSearched(true)
  }

  function handleSearch() {
    executeSearch(query, filters)
  }

  function handleFilterChange(nextFilters: SearchFilters) {
    setFilters(nextFilters)
    if (hasSearched || query.trim() || nextFilters.state || nextFilters.status) {
      executeSearch(query, nextFilters)
    }
  }

  function handleExampleClick(exampleQuery: string) {
    setQuery(exampleQuery)
    setFilters({})
    executeSearch(exampleQuery, {})
  }

  function handleReset() {
    setQuery('')
    setFilters({})
    setResults([])
    setStats(null)
    setHasSearched(false)
  }

  const statCards = [
    { label: 'Total Records', value: datasetStats.totalRecords },
    { label: 'Unique Names', value: datasetStats.uniqueNames },
    { label: 'With Former Name', value: datasetStats.recordsWithOldName },
    { label: 'States / UTs', value: datasetStats.statesCount },
    { label: 'Statuses', value: datasetStats.statusesCount },
  ]

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <Header totalRecords={datasetStats.totalRecords} onReset={handleReset} />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-12 pt-8 sm:px-6 sm:pt-12">
        <section className={hasSearched ? 'mx-auto max-w-4xl' : 'mx-auto max-w-3xl text-center'}>
          {!hasSearched ? (
            <div className="mb-7">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-brand">
                <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                Indian Company Registry Search
              </span>
              <h1 className="mt-4 text-3xl font-bold tracking-tight text-navy sm:text-5xl">
                Find the right company.
              </h1>
              <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-ink-muted sm:text-base">
                Search registered companies by current name, historical former name, or Corporate
                Identification Number (CIN) with typo-tolerant ranking and instant state or status
                filtering.
              </p>
            </div>
          ) : (
            <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
              <h1 className="text-xl font-bold tracking-tight text-navy sm:text-2xl">
                Company Search
              </h1>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-brand hover:underline"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Back to overview
              </button>
            </div>
          )}

          <div className="text-left">
            <SearchBar
              value={query}
              filters={filters}
              states={availableStates}
              statuses={availableStatuses}
              disabled={loading || Boolean(loadError)}
              onChange={setQuery}
              onSubmit={handleSearch}
              onFilterChange={handleFilterChange}
              onClearAll={handleReset}
            />
          </div>

          {!hasSearched && !loading && !loadError ? (
            <div className="mt-5">
              <p className="mb-2.5 text-xs font-semibold uppercase tracking-wide text-ink-muted">
                Try an example search
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {EXAMPLE_QUERIES.map((example) => (
                  <button
                    key={example.query}
                    type="button"
                    onClick={() => handleExampleClick(example.query)}
                    className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 text-xs text-ink shadow-xs transition-colors hover:border-brand/50 hover:bg-blue-50/50 hover:text-navy"
                  >
                    <span className="truncate font-medium">{example.label}</span>
                    <span className="hidden rounded bg-canvas px-1.5 py-0.5 text-[10px] font-semibold text-ink-muted sm:inline">
                      {example.category}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </section>

        {loading ? (
          <section className="mx-auto mt-10 max-w-md rounded-2xl border border-line bg-surface p-8 text-center shadow-xs">
            <Loader2 className="mx-auto h-7 w-7 animate-spin text-brand" aria-hidden="true" />
            <p className="mt-3 text-sm font-medium text-navy">Loading company dataset...</p>
            <p className="mt-1 text-xs text-ink-muted">Preparing local search index in browser.</p>
          </section>
        ) : null}

        {!loading && loadError ? (
          <section
            className="mx-auto mt-10 max-w-lg rounded-2xl border border-red-200 bg-red-50 p-6 text-center"
            role="alert"
          >
            <AlertCircle className="mx-auto h-7 w-7 text-red-600" aria-hidden="true" />
            <h2 className="mt-2 text-base font-semibold text-red-900">Unable to load dataset</h2>
            <p className="mt-1 text-sm text-red-700">{loadError}</p>
          </section>
        ) : null}

        {!loading && !loadError && !hasSearched ? (
          <>
            <section className="mt-10" aria-label="Dataset statistics">
              <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-sm font-semibold uppercase tracking-wide text-ink-muted">
                  Dataset Overview
                </h2>
                <span className="text-xs text-ink-muted">
                  Calculated dynamically from <code className="font-mono">companies.csv</code>
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                {statCards.map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-xl border border-line bg-surface p-4 shadow-xs"
                  >
                    <p className="text-2xl font-bold tabular-nums tracking-tight text-navy">
                      {stat.value.toLocaleString('en-IN')}
                    </p>
                    <p className="mt-1 text-xs font-medium text-ink-muted">{stat.label}</p>
                  </div>
                ))}
              </div>
            </section>

            <section className="mt-8" aria-label="Search guidance">
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-ink-muted">
                How to Search
              </h2>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="rounded-xl border border-line bg-surface p-5 shadow-xs">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-navy/10 text-navy">
                    <Hash className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <h3 className="mt-3 text-sm font-semibold text-navy">Exact &amp; Partial CIN</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
                    Look up any 21-character company number regardless of letter case. Single-character
                    typos and missing prefixes are also handled automatically.
                  </p>
                </div>

                <div className="rounded-xl border border-line bg-surface p-5 shadow-xs">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700">
                    <History className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <h3 className="mt-3 text-sm font-semibold text-navy">Former Name History</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
                    Search companies by their previous registered name. When a former name collides
                    with another company&apos;s current name, both records are returned.
                  </p>
                </div>

                <div className="rounded-xl border border-line bg-surface p-5 shadow-xs">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-brand">
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <h3 className="mt-3 text-sm font-semibold text-navy">
                    Duplicates &amp; Typo Tolerance
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
                    Every distinct company number is preserved — duplicate names across states are
                    clearly labeled with CIN, incorporation date, status, and paid-up capital.
                  </p>
                </div>
              </div>
            </section>
          </>
        ) : null}

        {!loading && !loadError && hasSearched ? (
          <section className="mt-7" aria-label="Search results">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-semibold text-navy">
                  {results.length.toLocaleString('en-IN')}{' '}
                  {results.length === 1 ? 'result' : 'results'}
                </p>
                {query.trim() ? (
                  <span className="text-xs text-ink-muted">
                    for <span className="font-medium text-ink">&ldquo;{query.trim()}&rdquo;</span>
                  </span>
                ) : (
                  <span className="text-xs text-ink-muted">matching active filters</span>
                )}
                {stats && stats.uniqueNames < results.length ? (
                  <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                    Duplicate names present ({stats.uniqueNames} unique)
                  </span>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                {filters.state ? (
                  <span className="rounded-full border border-line bg-surface px-2.5 py-0.5 font-medium text-navy">
                    State: {filters.state}
                  </span>
                ) : null}
                {filters.status ? (
                  <span className="rounded-full border border-line bg-surface px-2.5 py-0.5 font-medium text-navy">
                    Status: {filters.status}
                  </span>
                ) : null}
              </div>
            </div>

            {results.length > 0 ? (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {results.map((item) => (
                  <CompanyCard
                    key={item.company.company_number}
                    item={item}
                    duplicateInfo={duplicateLookup.get(item.company.company_number)}
                  />
                ))}
              </div>
            ) : (
              <div className="mx-auto max-w-xl rounded-2xl border border-line bg-surface p-8 text-center shadow-xs">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-canvas text-ink-muted">
                  <SearchX className="h-6 w-6" aria-hidden="true" />
                </div>
                <h2 className="mt-4 text-lg font-semibold text-navy">No matching companies found</h2>
                <p className="mt-1.5 text-sm text-ink-muted">
                  {query.trim()
                    ? `No records matched "${query.trim()}" with the current filters.`
                    : 'No records matched the selected filter combination.'}
                </p>

                <div className="mt-5 flex flex-wrap justify-center gap-2">
                  <button
                    type="button"
                    onClick={handleReset}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-brand-hover"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    Clear search &amp; filters
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExampleClick('Bluepeak Infra India Limited')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-4 py-2 text-xs font-semibold text-navy transition-colors hover:border-brand/50 hover:bg-canvas"
                  >
                    Try example query
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>

                <p className="mt-5 border-t border-line pt-4 text-xs text-ink-muted">
                  Searched across {datasetStats.totalRecords.toLocaleString('en-IN')} records (
                  {datasetStats.uniqueNames.toLocaleString('en-IN')} unique names,{' '}
                  {datasetStats.recordsWithOldName.toLocaleString('en-IN')} former names).
                </p>
              </div>
            )}
          </section>
        ) : null}
      </main>

      <footer className="border-t border-line bg-surface">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-5 text-xs text-ink-muted sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p className="font-medium text-navy">FileSure · Intelligent Company Search</p>
          <p>
            Fictional dataset disclaimer: All 600 company records are synthetic sample data stored
            locally for demonstration purposes only.
          </p>
        </div>
      </footer>
    </div>
  )
}

export default App
