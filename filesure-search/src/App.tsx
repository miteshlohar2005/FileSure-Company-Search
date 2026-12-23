import { useState, useEffect, useMemo } from 'react'
import {
  Building2,
  Database,
  MapPin,
  Activity,
  Hash,
  History,
  Sparkles,
  SearchX,
  AlertCircle,
  AlertTriangle,
  Loader2,
  ArrowRight,
  RotateCcw,
  X,
} from 'lucide-react'
import { performSearch } from './search/useSearch'
import type { SearchFilters, SearchResultItem } from './search/useSearch'
import type { Company } from './types/company'
import { parseCsvContent, computeStats } from './data/csvUtils'
import { Header } from './components/Header'
import { SearchBar } from './components/SearchBar'
import { CompanyCard } from './components/CompanyCard'
import { ComparisonBar, ComparisonPanel } from './components/ComparisonPanel'
import {
  MAX_COMPARE_ITEMS,
  MAX_QUERY_LENGTH,
  getDuplicateSummaryMessage,
  shouldShowBestMatch,
} from './utils/resultPresentation'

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
  const [submittedQuery, setSubmittedQuery] = useState('')
  const [filters, setFilters] = useState<SearchFilters>({})
  const [allCompanies, setAllCompanies] = useState<Company[]>([])
  const [results, setResults] = useState<SearchResultItem[]>([])
  const [hasSearched, setHasSearched] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [selectedForCompare, setSelectedForCompare] = useState<Company[]>([])
  const [isCompareOpen, setIsCompareOpen] = useState(false)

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

  const duplicateSummary = useMemo(() => getDuplicateSummaryMessage(results), [results])

  const isSubmittedQueryTooLong = hasSearched && submittedQuery.length > MAX_QUERY_LENGTH

  const selectedCompareSet = useMemo(
    () => new Set(selectedForCompare.map((c) => c.company_number)),
    [selectedForCompare]
  )

  function executeSearch(nextQuery: string, nextFilters: SearchFilters) {
    const trimmed = nextQuery.trim()
    const hasActiveFilters = Boolean(nextFilters.state || nextFilters.status)
    if (!trimmed && !hasActiveFilters) {
      setHasSearched(false)
      setSubmittedQuery('')
      setResults([])
      return
    }
    const outcome = performSearch(allCompanies, trimmed, nextFilters)
    setResults(outcome.results)
    setSubmittedQuery(trimmed)
    setHasSearched(true)
  }

  function handleSearch() {
    executeSearch(query, filters)
  }

  function handleClearQuery() {
    setQuery('')
    if (filters.state || filters.status) {
      executeSearch('', filters)
    } else {
      setSubmittedQuery('')
      setResults([])
      setHasSearched(false)
    }
  }

  function handleFilterChange(nextFilters: SearchFilters) {
    setFilters(nextFilters)
    if (hasSearched || query.trim() || nextFilters.state || nextFilters.status) {
      executeSearch(query, nextFilters)
    }
  }

  function handleRemoveStateFilter() {
    handleFilterChange({ ...filters, state: undefined })
  }

  function handleRemoveStatusFilter() {
    handleFilterChange({ ...filters, status: undefined })
  }

  function handleClearFiltersOnly() {
    handleFilterChange({})
  }

  function handleShortenQuery() {
    const shortened = query.trim().slice(0, MAX_QUERY_LENGTH).trim()
    setQuery(shortened)
    executeSearch(shortened, filters)
  }

  function handleExampleClick(exampleQuery: string) {
    setQuery(exampleQuery)
    setFilters({})
    executeSearch(exampleQuery, {})
  }

  function handleReset() {
    setQuery('')
    setSubmittedQuery('')
    setFilters({})
    setResults([])
    setHasSearched(false)
  }

  function handleToggleCompare(company: Company) {
    setSelectedForCompare((prev) => {
      const exists = prev.some((c) => c.company_number === company.company_number)
      if (exists) {
        const next = prev.filter((c) => c.company_number !== company.company_number)
        if (next.length === 0) setIsCompareOpen(false)
        return next
      }
      if (prev.length >= MAX_COMPARE_ITEMS) return prev
      return [...prev, company]
    })
  }

  function handleRemoveCompare(companyNumber: string) {
    setSelectedForCompare((prev) => {
      const next = prev.filter((c) => c.company_number !== companyNumber)
      if (next.length === 0) setIsCompareOpen(false)
      return next
    })
  }

  function handleClearCompare() {
    setSelectedForCompare([])
    setIsCompareOpen(false)
  }

  const statCards = [
    { label: 'Total Records', value: datasetStats.totalRecords, icon: Database },
    { label: 'Unique Names', value: datasetStats.uniqueNames, icon: Building2 },
    { label: 'With Former Name', value: datasetStats.recordsWithOldName, icon: History },
    { label: 'States / UTs', value: datasetStats.statesCount, icon: MapPin },
    { label: 'Statuses', value: datasetStats.statusesCount, icon: Activity },
  ]

  const liveAnnouncement = loading
    ? 'Loading company dataset.'
    : !hasSearched
      ? ''
      : isSubmittedQueryTooLong
        ? `Search query exceeds ${MAX_QUERY_LENGTH} characters. Shorten your query to search.`
        : results.length === 0
          ? 'No matching companies found.'
          : `${results.length} ${results.length === 1 ? 'result' : 'results'} found.${duplicateSummary ? ` ${duplicateSummary}` : ''}`

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <Header totalRecords={datasetStats.totalRecords} onReset={handleReset} />

      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {liveAnnouncement}
      </div>

      <main
        className={`mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6 ${
          hasSearched ? 'pt-4 sm:pt-6' : 'pt-6 sm:pt-8'
        } ${selectedForCompare.length > 0 ? 'pb-28' : 'pb-10'}`}
      >
        <section className={hasSearched ? 'mx-auto max-w-4xl' : 'mx-auto max-w-3xl text-center'}>
          {!hasSearched ? (
            <div className="mb-5">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-brand">
                <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                Indian Company Registry Search
              </span>
              <h1 className="mt-3 text-3xl font-bold tracking-tight text-navy sm:text-5xl">
                Find the right company.
              </h1>
              <p className="mx-auto mt-2.5 max-w-xl text-sm leading-relaxed text-ink-muted sm:text-base">
                Search by current name, former name, or CIN with typo tolerance and instant
                filters.
              </p>
            </div>
          ) : (
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
              <h1 className="text-lg font-bold tracking-tight text-navy sm:text-xl">
                Company Search
              </h1>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex min-h-[32px] items-center gap-1.5 text-xs font-medium text-brand hover:underline"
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
              onClearQuery={handleClearQuery}
              onSubmit={handleSearch}
              onFilterChange={handleFilterChange}
              onClearAll={handleReset}
            />
          </div>

          {!hasSearched && !loading && !loadError ? (
            <div className="mt-4">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-muted">
                Try an example search
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {EXAMPLE_QUERIES.map((example) => (
                  <button
                    key={example.query}
                    type="button"
                    onClick={() => handleExampleClick(example.query)}
                    className="inline-flex min-h-[34px] max-w-full items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1 text-xs text-ink shadow-xs transition-colors hover:border-brand/50 hover:bg-blue-50/50 hover:text-navy"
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
          <section className="mx-auto mt-8 max-w-md rounded-2xl border border-line bg-surface p-8 text-center shadow-xs">
            <Loader2 className="mx-auto h-7 w-7 animate-spin text-brand" aria-hidden="true" />
            <p className="mt-3 text-sm font-medium text-navy">Loading company dataset...</p>
            <p className="mt-1 text-xs text-ink-muted">Preparing local search index in browser.</p>
          </section>
        ) : null}

        {!loading && loadError ? (
          <section
            className="mx-auto mt-8 max-w-lg rounded-2xl border border-red-200 bg-red-50 p-6 text-center"
            role="alert"
          >
            <AlertCircle className="mx-auto h-7 w-7 text-red-600" aria-hidden="true" />
            <h2 className="mt-2 text-base font-semibold text-red-900">Unable to load dataset</h2>
            <p className="mt-1 text-sm text-red-700">{loadError}</p>
          </section>
        ) : null}

        {!loading && !loadError && !hasSearched ? (
          <>
            <section className="mt-8" aria-label="Dataset statistics">
              <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-sm font-semibold uppercase tracking-wide text-ink-muted">
                  Dataset Overview
                </h2>
                <span className="text-xs text-ink-muted">
                  Fictional sample data · calculated from{' '}
                  <code className="font-mono">companies.csv</code>
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                {statCards.map((stat) => {
                  const Icon = stat.icon
                  return (
                    <div
                      key={stat.label}
                      className="rounded-xl border border-line bg-surface p-4 shadow-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-2xl font-bold tabular-nums tracking-tight text-navy">
                          {stat.value.toLocaleString('en-IN')}
                        </p>
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-canvas text-ink-muted">
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </span>
                      </div>
                      <p className="mt-1 text-xs font-medium text-ink-muted">{stat.label}</p>
                    </div>
                  )
                })}
              </div>
            </section>

            <section className="mt-7" aria-label="Search guidance">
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
                    Duplicates &amp; Comparison
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
                    Every distinct CIN is preserved. Select up to three results to compare name
                    history, state, status, incorporation date, and paid-up capital side by side.
                  </p>
                </div>
              </div>
            </section>
          </>
        ) : null}

        {!loading && !loadError && hasSearched ? (
          <section className="mt-4" aria-label="Search results">
            <div className="mb-3.5 flex flex-col gap-2 border-b border-line pb-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-semibold text-navy">
                  {results.length.toLocaleString('en-IN')}{' '}
                  {results.length === 1 ? 'result' : 'results'}
                </p>
                {submittedQuery ? (
                  <span className="max-w-full truncate text-xs text-ink-muted">
                    for{' '}
                    <span className="font-medium text-ink">
                      &ldquo;{submittedQuery.length > 48 ? `${submittedQuery.slice(0, 48)}…` : submittedQuery}&rdquo;
                    </span>
                  </span>
                ) : (
                  <span className="text-xs text-ink-muted">matching active filters</span>
                )}
                {duplicateSummary ? (
                  <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                    {duplicateSummary}
                  </span>
                ) : null}
              </div>

              {filters.state || filters.status ? (
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  {filters.state ? (
                    <button
                      type="button"
                      onClick={handleRemoveStateFilter}
                      aria-label={`Remove state filter: ${filters.state}`}
                      className="inline-flex min-h-[28px] items-center gap-1 rounded-full border border-line bg-surface px-2.5 py-0.5 font-medium text-navy transition-colors hover:border-brand/40 hover:bg-blue-50/40"
                    >
                      <span>State: {filters.state}</span>
                      <X className="h-3 w-3 text-ink-muted" aria-hidden="true" />
                    </button>
                  ) : null}
                  {filters.status ? (
                    <button
                      type="button"
                      onClick={handleRemoveStatusFilter}
                      aria-label={`Remove status filter: ${filters.status}`}
                      className="inline-flex min-h-[28px] items-center gap-1 rounded-full border border-line bg-surface px-2.5 py-0.5 font-medium text-navy transition-colors hover:border-brand/40 hover:bg-blue-50/40"
                    >
                      <span>Status: {filters.status}</span>
                      <X className="h-3 w-3 text-ink-muted" aria-hidden="true" />
                    </button>
                  ) : null}
                </div>
              ) : null}
            </div>

            {isSubmittedQueryTooLong ? (
              <div className="mx-auto max-w-xl rounded-2xl border border-amber-200 bg-amber-50 p-6 text-center shadow-xs sm:p-8">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-700">
                  <AlertTriangle className="h-6 w-6" aria-hidden="true" />
                </div>
                <h2 className="mt-3 text-lg font-semibold text-navy">Search query is too long</h2>
                <p className="mt-1.5 text-sm text-ink-muted">
                  Please keep queries to {MAX_QUERY_LENGTH} characters or fewer. Your search has{' '}
                  {submittedQuery.length} characters.
                </p>
                <div className="mt-5 flex flex-wrap justify-center gap-2">
                  <button
                    type="button"
                    onClick={handleShortenQuery}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-brand px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-brand-hover"
                  >
                    Shorten to {MAX_QUERY_LENGTH} characters
                  </button>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-line bg-surface px-4 py-2 text-xs font-semibold text-navy transition-colors hover:border-brand/50"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    Clear search
                  </button>
                </div>
              </div>
            ) : results.length > 0 ? (
              <div
                className={
                  results.length === 1
                    ? 'mx-auto w-full max-w-lg'
                    : 'grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3'
                }
              >
                {results.map((item, idx) => (
                  <CompanyCard
                    key={item.company.company_number}
                    item={item}
                    query={submittedQuery}
                    filters={filters}
                    isBestMatch={shouldShowBestMatch(results, idx)}
                    duplicateInfo={duplicateLookup.get(item.company.company_number)}
                    isSelectedForCompare={selectedCompareSet.has(item.company.company_number)}
                    compareDisabled={selectedForCompare.length >= MAX_COMPARE_ITEMS}
                    onToggleCompare={handleToggleCompare}
                  />
                ))}
              </div>
            ) : (
              <div className="mx-auto max-w-xl rounded-2xl border border-line bg-surface p-6 text-center shadow-xs sm:p-8">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-canvas text-ink-muted">
                  <SearchX className="h-6 w-6" aria-hidden="true" />
                </div>
                <h2 className="mt-4 text-lg font-semibold text-navy">No matching companies found</h2>
                <p className="mt-1.5 text-sm text-ink-muted">
                  {submittedQuery
                    ? `No records matched "${submittedQuery}" with the current filters.`
                    : 'No records matched the selected filter combination.'}
                </p>

                <div className="mt-5 flex flex-wrap justify-center gap-2">
                  {filters.state || filters.status ? (
                    <button
                      type="button"
                      onClick={handleClearFiltersOnly}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-brand px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-brand-hover"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                      Remove filters
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={handleReset}
                    className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
                      filters.state || filters.status
                        ? 'border border-line bg-surface text-navy hover:border-brand/50 hover:bg-canvas'
                        : 'bg-brand text-white hover:bg-brand-hover'
                    }`}
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    Clear search &amp; filters
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExampleClick('Bluepeak Infra India Limited')}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-line bg-surface px-4 py-2 text-xs font-semibold text-navy transition-colors hover:border-brand/50 hover:bg-canvas"
                  >
                    Try example query
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>

                <p className="mt-5 border-t border-line pt-4 text-xs text-ink-muted">
                  Searched across {datasetStats.totalRecords.toLocaleString('en-IN')} fictional
                  sample records ({datasetStats.uniqueNames.toLocaleString('en-IN')} unique names,{' '}
                  {datasetStats.recordsWithOldName.toLocaleString('en-IN')} former names).
                </p>
              </div>
            )}
          </section>
        ) : null}
      </main>

      <footer className="border-t border-line bg-surface">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-4 text-xs text-ink-muted sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p className="font-medium text-navy">FileSure · Intelligent Company Search</p>
          <p>
            Fictional demonstration dataset: all 600 company records are synthetic sample data
            stored locally in your browser.
          </p>
        </div>
      </footer>

      <ComparisonBar
        companies={selectedForCompare}
        onOpen={() => setIsCompareOpen(true)}
        onRemove={handleRemoveCompare}
        onClear={handleClearCompare}
      />

      <ComparisonPanel
        companies={selectedForCompare}
        isOpen={isCompareOpen}
        onClose={() => setIsCompareOpen(false)}
        onRemove={handleRemoveCompare}
        onClear={handleClearCompare}
      />
    </div>
  )
}

export default App
