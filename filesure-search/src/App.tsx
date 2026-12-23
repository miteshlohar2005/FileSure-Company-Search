import { useState, useEffect } from 'react'
import { performSearch } from './search/useSearch'
import type { Company, DatasetStats } from './types/company'
import './App.css'

function App() {
  const [query, setQuery] = useState('')
  const [filters, setFilters] = useState<{ state?: string; status?: string }>({})
  const [results, setResults] = useState<Company[]>([])
  const [stats, setStats] = useState<DatasetStats | null>(null)
  const [loading, setLoading] = useState(true)

  // Initialize search data on mount - data loads on first search
  useEffect(() => {
    // Empty - data loads on first search
  }, [])

  const handleSearch = async () => {
    const trimmedQuery = query.trim()
    if (!trimmedQuery) {
      setResults([])
      setStats(null)
      setLoading(false)
      return
    }

    setLoading(true)

    try {
      const { results: searchResults, stats: datasetStats } = await performSearch(trimmedQuery, filters)
      setResults(searchResults)
      setStats(datasetStats)
    } catch (err) {
      console.error("Search error:", err)
      setStats(null)
    } finally {
      setLoading(false)
    }
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setQuery(e.target.value)
  }

  const handleEnterKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch()
    }
  }

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <header className="max-w-6xl mx-auto mb-8">
        <h1 className="text-3xl md:text-4xl font-bold tracking-tighter mb-2">
          FileSure – Intelligent Company Search
        </h1>
        <p className="text-muted-foreground max-w-2xl">
          Search companies by current name, old name or company registration number.
        </p>
      </header>

      {/* Search form */}
      <section className="mb-8">
        <div className="max-w-2xl mx-auto">
          <div className="rounded-2xl border border-border/50 bg-card p-4 flex flex-col sm:flex-row gap-3">
            <div className="flex-1 relative">
              <svg
                className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                id="search-input"
                placeholder="Search by company name, old name, or CIN..."
                value={query}
                onChange={handleInputChange}
                onKeyDown={handleEnterKey}
                className="bg-transparent outline-none w-full pl-10 pr-4 py-2 text-lg leading-relaxed"
                aria-label="Search companies"
                autoComplete="off"
              />
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <select
                onChange={(e) => setFilters({ ...filters, state: e.target.value }) }
                value={filters.state || ''}
                className="bg-transparent border-b border-border/50 rounded-none w-48 py-1.5 text-sm focus:outline-none focus:border-accent"
                aria-label="Filter by state"
              >
                <option value="">All states</option>
                <option value="Uttar Pradesh">Uttar Pradesh</option>
                <option value="Rajasthan">Rajasthan</option>
                <option value="Maharashtra">Maharashtra</option>
                <option value="Karnataka">Karnataka</option>
                <option value="Gujarat">Gujarat</option>
                <option value="Tamil Nadu">Tamil Nadu</option>
                <option value="Telangana">Telangana</option>
                <option value="Kerala">Kerala</option>
                <option value="West Bengal">West Bengal</option>
                <option value="Delhi">Delhi</option>
              </select>

              <select
                onChange={(e) => setFilters({ ...filters, status: e.target.value }) }
                value={filters.status || ''}
                className="bg-transparent border-b border-border/50 rounded-none w-48 py-1.5 text-sm focus:outline-none focus:border-accent"
                aria-label="Filter by status"
              >
                <option value="">All statuses</option>
                <option value="Active">Active</option>
                <option value="Strike Off">Strike Off</option>
                <option value="Amalgamated">Amalgamated</option>
                <option value="Under Liquidation">Under Liquidation</option>
              </select>
            </div>
          </div>
        </div>
      </section>

      {/* Results section */}
      <section className="max-w-6xl mx-auto pt-8">
        {/* Loading state */}
        {loading ? (
          <div className="rounded-2xl border border-border/50 bg-card p-6 text-center">
            <svg
              className="mx-auto mb-3 text-muted-foreground animate-spin"
              width="32"
              height="32"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <p>Loading company data...</p>
          </div>
        ) : null}

        {/* Results or empty state */}
        {!loading && (
          <div>
            {results.length > 0 ? (
              <div className="mb-4">
                <p className="text-sm text-muted-foreground">
                  {results.length} results{(stats && results.length !== stats.uniqueNames ? ` (of ${stats.uniqueNames} unique names)` : '')}
                </p>

                {/* Duplicate name chip */}
                {stats && stats.uniqueNames < results.length && (
                  <span className="text-xs px-2 py-1 rounded bg-accent/20 text-accent ml-2">
                    Some names have duplicates
                  </span>
                )}
              </div>
            ) : null}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {results.map((company) => (
                <article
                  key={company.company_number}
                  className="group rounded-xl border border-border/50 bg-card p-4 hover:border-accent transition-colors"
                >
                  <h3 className="text-lg font-medium line-clamp-2 mb-2">
                    {company.name}
                  </h3>

                  <div className="text-sm text-muted-foreground mb-2">
                    <span className="mr-3">CIN: {company.company_number}</span>
                    {company.old_name && (
                      <span>
                        • Old name: {company.old_name}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2 text-xs">
                    <span className={`
                      px-2 py-1 rounded text-${company.status === 'Active' ? 'foreground' : 'muted-foreground'}
                      ${company.status === 'Active' ? 'bg-accent/10' : ''}
                    `}>
                      {company.status}
                    </span>
                    <span>• {company.state}</span>
                    <span>• Incorporated: {company.incorporated}</span>
                  </div>
                </article>
              ))}
            </div>

            {!results.length && stats && (
              <div className="mt-6 text-center">
                <p className="text-sm text-muted-foreground mb-2">
                  No companies match your search criteria.
                </p>
                <ul className="list-disc list-inside text-sm max-w-md mx-auto space-y-1">
                  <li>Total records: {stats.totalRecords}</li>
                  <li>Unique company names: {stats.uniqueNames}</li>
                  <li>Records with old names: {stats.recordsWithOldName}</li>
                  <li>States: {stats.statesCount}</li>
                  <li>Statuses: {stats.statusesCount}</li>
                </ul>
                <p className="text-xs text-muted-foreground mt-2">
                  Try adjusting your query or filters
                </p>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  )
}

export default App
