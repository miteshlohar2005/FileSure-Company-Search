import { useState, useEffect, useMemo, useRef } from 'react'
import {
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
import { Sidebar } from './components/Sidebar'
import type { WorkspaceSection } from './components/Sidebar'
import { SearchBar } from './components/SearchBar'
import { CompanyCard } from './components/CompanyCard'
import { DatasetOverview } from './components/DatasetOverview'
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
  tag: string
}

const EXAMPLE_QUERIES: ExampleQuery[] = [
  {
    label: 'Bluepeak Infra India Limited',
    query: 'Bluepeak Infra India Limited',
    tag: 'Exact',
  },
  {
    label: 'Manthan Logistics Private Limited',
    query: 'Manthan Logistics Private Limited',
    tag: 'Duplicate',
  },
  {
    label: 'Everline Foods Pvt Ltd',
    query: 'Everline Foods Pvt Ltd',
    tag: 'Former name',
  },
  {
    label: 'U63241UP2023PTC100000',
    query: 'U63241UP2023PTC100000',
    tag: 'CIN',
  },
  {
    label: 'Bluekpeak Infra India Limited',
    query: 'Bluekpeak Infra India Limited',
    tag: 'Typo',
  },
]

function App() {
  const [activeSection, setActiveSection] = useState<WorkspaceSection>('search')
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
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
  const [compareNotice, setCompareNotice] = useState<string | null>(null)
  const noticeTimerRef = useRef<number | null>(null)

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

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current)
      }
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

  function showNotice(message: string) {
    setCompareNotice(message)
    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current)
    }
    noticeTimerRef.current = window.setTimeout(() => setCompareNotice(null), 3500)
  }

  function executeSearch(nextQuery: string, nextFilters: SearchFilters) {
    const trimmed = nextQuery.trim()
    const hasActiveFilters = Boolean(nextFilters.state || nextFilters.status)
    setActiveSection('search')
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
    setActiveSection('search')
    setQuery('')
    setSubmittedQuery('')
    setFilters({})
    setResults([])
    setHasSearched(false)
    setCompareNotice(null)
  }

  function handleSelectSearchNav() {
    setActiveSection('search')
    window.setTimeout(() => {
      const input = document.getElementById('search-input')
      if (input instanceof HTMLInputElement) input.focus()
    }, 0)
  }

  function handleSelectOverviewNav() {
    setActiveSection('overview')
  }

  function handleOpenCompareNav() {
    if (selectedForCompare.length > 0) {
      setIsCompareOpen(true)
    } else {
      setActiveSection('search')
      showNotice('Select up to 3 companies from search results using Compare to open the comparison view.')
    }
  }

  function handleFilterByStateFromOverview(state: string) {
    setQuery('')
    const nextFilters = { state }
    setFilters(nextFilters)
    executeSearch('', nextFilters)
  }

  function handleFilterByStatusFromOverview(status: string) {
    setQuery('')
    const nextFilters = { status }
    setFilters(nextFilters)
    executeSearch('', nextFilters)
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

  const summaryMetrics = [
    { label: 'Total Records', value: datasetStats.totalRecords },
    { label: 'Unique Names', value: datasetStats.uniqueNames },
    { label: 'With Former Name', value: datasetStats.recordsWithOldName },
    { label: 'States / UTs', value: datasetStats.statesCount },
    { label: 'Statuses', value: datasetStats.statusesCount },
  ]

  const liveAnnouncement = loading
    ? 'Loading company dataset.'
    : activeSection === 'overview'
      ? 'Dataset overview displayed.'
      : !hasSearched
        ? ''
        : isSubmittedQueryTooLong
          ? `Search query exceeds ${MAX_QUERY_LENGTH} characters. Shorten your query to search.`
          : results.length === 0
            ? 'No matching companies found.'
            : `${results.length} ${results.length === 1 ? 'result' : 'results'} found.${duplicateSummary ? ` ${duplicateSummary}` : ''}`

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <Header onReset={handleReset} onOpenMenu={() => setIsMobileMenuOpen(true)} />

      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {liveAnnouncement}
      </div>

      <div className="flex flex-1">
        <Sidebar
          activeSection={activeSection}
          stats={datasetStats}
          compareCount={selectedForCompare.length}
          isMobileOpen={isMobileMenuOpen}
          onSelectSearch={handleSelectSearchNav}
          onSelectOverview={handleSelectOverviewNav}
          onOpenCompare={handleOpenCompareNav}
          onCloseMobile={() => setIsMobileMenuOpen(false)}
        />

        <div className="flex min-w-0 flex-1 flex-col">
          <main
            className={`mx-auto w-full max-w-[1280px] flex-1 px-4 pt-4 sm:px-6 ${
              selectedForCompare.length > 0 ? 'pb-28' : 'pb-8'
            }`}
          >
            {loading ? (
              <section className="mx-auto mt-8 max-w-md rounded-md border border-line bg-surface p-6 text-center">
                <Loader2 className="mx-auto h-6 w-6 animate-spin text-teal" aria-hidden="true" />
                <p className="mt-2.5 text-sm font-medium text-ink">Loading company dataset…</p>
                <p className="mt-1 text-xs text-ink-muted">
                  Preparing local search index in browser.
                </p>
              </section>
            ) : null}

            {!loading && loadError ? (
              <section
                className="mx-auto mt-8 max-w-lg rounded-md border border-red-200 bg-red-50 p-6 text-center"
                role="alert"
              >
                <AlertCircle className="mx-auto h-6 w-6 text-red-700" aria-hidden="true" />
                <h1 className="mt-2 text-base font-semibold text-red-900">
                  Unable to load dataset
                </h1>
                <p className="mt-1 text-sm text-red-700">{loadError}</p>
              </section>
            ) : null}

            {!loading && !loadError && activeSection === 'overview' ? (
              <DatasetOverview
                companies={allCompanies}
                stats={datasetStats}
                onFilterByState={handleFilterByStateFromOverview}
                onFilterByStatus={handleFilterByStatusFromOverview}
                onSearchName={handleExampleClick}
              />
            ) : null}

            {!loading && !loadError && activeSection === 'search' ? (
              <div className="space-y-3">
                <div className="flex flex-wrap items-end justify-between gap-2">
                  <div>
                    <h1 className="text-xl font-semibold tracking-tight text-ink sm:text-2xl">
                      Company Directory
                    </h1>
                    <p className="mt-0.5 text-sm text-ink-subtle">
                      Find the right company. Search by current name, former name, or CIN.
                    </p>
                  </div>

                  {hasSearched ? (
                    <button
                      type="button"
                      onClick={handleReset}
                      className="inline-flex min-h-[32px] items-center gap-1.5 rounded border border-line bg-surface px-2.5 py-1 text-xs font-medium text-ink transition-colors hover:border-line-strong hover:text-teal"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      Back to overview
                    </button>
                  ) : null}
                </div>

                {compareNotice ? (
                  <div
                    className="flex items-center justify-between gap-2 rounded-md border border-teal-border bg-teal-soft px-3 py-2 text-xs text-navy"
                    role="status"
                  >
                    <span>{compareNotice}</span>
                    <button
                      type="button"
                      onClick={() => setCompareNotice(null)}
                      aria-label="Dismiss notice"
                      className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded text-ink-muted hover:bg-white/70 hover:text-navy"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                ) : null}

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

                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <span className="mr-0.5 font-medium text-ink-subtle">Examples:</span>
                  {EXAMPLE_QUERIES.map((example) => (
                    <button
                      key={example.query}
                      type="button"
                      onClick={() => handleExampleClick(example.query)}
                      className="inline-flex h-7 max-w-full items-center gap-1.5 rounded border border-line bg-surface px-2.5 text-xs text-ink transition-colors hover:border-teal hover:bg-teal-soft hover:text-teal"
                    >
                      <span className="truncate font-medium">{example.label}</span>
                      <span className="hidden text-[10px] text-ink-muted sm:inline">
                        {example.tag}
                      </span>
                    </button>
                  ))}
                </div>

                {!hasSearched ? (
                  <div className="space-y-4 pt-1">
                    <section aria-label="Dataset Overview">
                      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
                        <h2 className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                          Dataset Overview
                        </h2>
                        <button
                          type="button"
                          onClick={handleSelectOverviewNav}
                          className="inline-flex items-center gap-1 text-xs font-medium text-teal hover:underline"
                        >
                          View state &amp; status breakdown
                          <ArrowRight className="h-3 w-3" aria-hidden="true" />
                        </button>
                      </div>
                      <dl className="grid grid-cols-2 divide-x divide-y divide-line overflow-hidden rounded-md border border-line bg-surface sm:grid-cols-3 lg:grid-cols-5 lg:divide-y-0">
                        {summaryMetrics.map((stat) => (
                          <div key={stat.label} className="px-4 py-3">
                            <dt className="text-[11px] font-medium text-ink-muted">{stat.label}</dt>
                            <dd className="mt-0.5 font-mono text-2xl font-semibold tabular-nums text-navy">
                              {stat.value.toLocaleString('en-IN')}
                            </dd>
                          </div>
                        ))}
                      </dl>
                    </section>

                    <section
                      aria-label="Search syntax reference"
                      className="grid grid-cols-1 divide-y divide-line rounded-md border border-line bg-surface md:grid-cols-3 md:divide-x md:divide-y-0"
                    >
                      <div className="p-4">
                        <h3 className="text-xs font-semibold uppercase tracking-wide text-navy">
                          Company Number (CIN)
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                          Case-insensitive lookup for exact 21-character CINs, partial prefixes, and
                          single-character typos.
                        </p>
                      </div>
                      <div className="p-4">
                        <h3 className="text-xs font-semibold uppercase tracking-wide text-navy">
                          Former Name History
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                          Matches previous registered names and preserves collisions when a former
                          name equals another company&apos;s current name.
                        </p>
                      </div>
                      <div className="p-4">
                        <h3 className="text-xs font-semibold uppercase tracking-wide text-navy">
                          Duplicates &amp; Comparison
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                          Records are keyed strictly by CIN. Select up to three entries to inspect
                          their details side by side.
                        </p>
                      </div>
                    </section>
                  </div>
                ) : (
                  <section aria-label="Search results" className="space-y-3">
                    <div className="flex flex-col gap-2 border-b border-line pb-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-ink">
                          {results.length.toLocaleString('en-IN')}{' '}
                          {results.length === 1 ? 'result' : 'results'}
                        </p>
                        {submittedQuery ? (
                          <span className="max-w-full truncate text-xs text-ink-subtle">
                            for{' '}
                            <span className="font-medium text-ink">
                              &ldquo;
                              {submittedQuery.length > 48
                                ? `${submittedQuery.slice(0, 48)}…`
                                : submittedQuery}
                              &rdquo;
                            </span>
                          </span>
                        ) : (
                          <span className="text-xs text-ink-subtle">matching active filters</span>
                        )}
                        {duplicateSummary ? (
                          <span className="rounded border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                            {duplicateSummary}
                          </span>
                        ) : null}
                      </div>

                      {filters.state || filters.status ? (
                        <div className="flex flex-wrap items-center gap-1.5">
                          {filters.state ? (
                            <button
                              type="button"
                              onClick={handleRemoveStateFilter}
                              aria-label={`Remove state filter: ${filters.state}`}
                              className="inline-flex min-h-[28px] items-center gap-1 rounded border border-line bg-surface px-2 py-0.5 text-xs font-medium text-ink transition-colors hover:border-teal hover:text-teal"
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
                              className="inline-flex min-h-[28px] items-center gap-1 rounded border border-line bg-surface px-2 py-0.5 text-xs font-medium text-ink transition-colors hover:border-teal hover:text-teal"
                            >
                              <span>Status: {filters.status}</span>
                              <X className="h-3 w-3 text-ink-muted" aria-hidden="true" />
                            </button>
                          ) : null}
                        </div>
                      ) : null}
                    </div>

                    {isSubmittedQueryTooLong ? (
                      <div className="mx-auto max-w-xl rounded-md border border-amber-200 bg-amber-50 p-6 text-center">
                        <AlertTriangle
                          className="mx-auto h-6 w-6 text-amber-700"
                          aria-hidden="true"
                        />
                        <h2 className="mt-2.5 text-base font-semibold text-navy">
                          Search query is too long
                        </h2>
                        <p className="mt-1 text-sm text-ink-subtle">
                          Please keep queries to {MAX_QUERY_LENGTH} characters or fewer. Your search
                          has {submittedQuery.length} characters.
                        </p>
                        <div className="mt-4 flex flex-wrap justify-center gap-2">
                          <button
                            type="button"
                            onClick={handleShortenQuery}
                            className="inline-flex min-h-[36px] items-center gap-1.5 rounded bg-teal px-4 py-1.5 text-xs font-medium text-white transition-colors hover:bg-teal-hover"
                          >
                            Shorten to {MAX_QUERY_LENGTH} characters
                          </button>
                          <button
                            type="button"
                            onClick={handleReset}
                            className="inline-flex min-h-[36px] items-center gap-1.5 rounded border border-line bg-surface px-4 py-1.5 text-xs font-medium text-ink transition-colors hover:border-line-strong"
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
                            ? 'w-full max-w-lg'
                            : 'grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3'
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
                            isSelectedForCompare={selectedCompareSet.has(
                              item.company.company_number
                            )}
                            compareDisabled={selectedForCompare.length >= MAX_COMPARE_ITEMS}
                            onToggleCompare={handleToggleCompare}
                          />
                        ))}
                      </div>
                    ) : (
                      <div className="mx-auto max-w-xl rounded-md border border-line bg-surface p-6 text-center">
                        <SearchX className="mx-auto h-7 w-7 text-ink-muted" aria-hidden="true" />
                        <h2 className="mt-3 text-base font-semibold text-navy">
                          No matching companies found
                        </h2>
                        <p className="mt-1 text-sm text-ink-muted">
                          {submittedQuery
                            ? `No records matched "${submittedQuery}" with the current filters.`
                            : 'No records matched the selected filter combination.'}
                        </p>

                        <div className="mt-4 flex flex-wrap justify-center gap-2">
                          {filters.state || filters.status ? (
                            <button
                              type="button"
                              onClick={handleClearFiltersOnly}
                              className="inline-flex min-h-[36px] items-center gap-1.5 rounded bg-teal px-4 py-1.5 text-xs font-medium text-white transition-colors hover:bg-teal-hover"
                            >
                              <X className="h-3.5 w-3.5" aria-hidden="true" />
                              Remove filters
                            </button>
                          ) : null}
                          <button
                            type="button"
                            onClick={handleReset}
                            className={`inline-flex min-h-[36px] items-center gap-1.5 rounded px-4 py-1.5 text-xs font-medium transition-colors ${
                              filters.state || filters.status
                                ? 'border border-line bg-surface text-ink hover:border-line-strong'
                                : 'bg-teal text-white hover:bg-teal-hover'
                            }`}
                          >
                            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                            Clear search &amp; filters
                          </button>
                          <button
                            type="button"
                            onClick={() => handleExampleClick('Bluepeak Infra India Limited')}
                            className="inline-flex min-h-[36px] items-center gap-1.5 rounded border border-line bg-surface px-4 py-1.5 text-xs font-medium text-ink transition-colors hover:border-teal hover:text-teal"
                          >
                            Try example query
                            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>

                        <p className="mt-4 border-t border-line pt-3 text-xs text-ink-muted">
                          Searched {datasetStats.totalRecords.toLocaleString('en-IN')} fictional
                          sample records ({datasetStats.uniqueNames.toLocaleString('en-IN')} unique
                          names, {datasetStats.recordsWithOldName.toLocaleString('en-IN')} former
                          names).
                        </p>
                      </div>
                    )}
                  </section>
                )}
              </div>
            ) : null}
          </main>

          <footer className="border-t border-line bg-surface">
            <div className="mx-auto flex max-w-[1280px] flex-col gap-1 px-4 py-3 text-xs text-ink-muted sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <p className="font-medium text-ink">FileSure · Company Research Workspace</p>
              <p>
                Fictional demonstration dataset: all 600 company records are synthetic sample data
                stored locally in your browser.
              </p>
            </div>
          </footer>
        </div>
      </div>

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
