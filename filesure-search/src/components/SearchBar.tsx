import type { FormEvent } from 'react'
import { Search, X, AlertTriangle } from 'lucide-react'
import type { SearchFilters } from '../search/useSearch'
import { MAX_QUERY_LENGTH } from '../utils/resultPresentation'

export interface SearchBarProps {
  value: string
  filters: SearchFilters
  states: string[]
  statuses: string[]
  disabled?: boolean
  onChange: (value: string) => void
  onClearQuery: () => void
  onSubmit: () => void
  onFilterChange: (next: SearchFilters) => void
  onClearAll: () => void
}

export function SearchBar({
  value,
  filters,
  states,
  statuses,
  disabled,
  onChange,
  onClearQuery,
  onSubmit,
  onFilterChange,
  onClearAll,
}: SearchBarProps) {
  const hasFilters = Boolean(filters.state || filters.status)
  const hasAnyInput = Boolean(value.trim() || hasFilters)
  const trimmedLen = value.trim().length
  const isOverLimit = trimmedLen > MAX_QUERY_LENGTH
  const isNearLimit = trimmedLen > 90 && !isOverLimit

  function handleFormSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    onSubmit()
  }

  return (
    <form
      onSubmit={handleFormSubmit}
      className="w-full rounded-md border border-line bg-surface p-3 shadow-[0_1px_2px_rgba(20,43,64,0.04)]"
      role="search"
      aria-label="Company search form"
    >
      <div className="flex flex-col gap-2 md:flex-row md:items-center">
        <div className="relative min-w-0 flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
            aria-hidden="true"
          />
          <input
            id="search-input"
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Search by company name, former name, or CIN..."
            disabled={disabled}
            autoComplete="off"
            aria-invalid={isOverLimit || undefined}
            aria-describedby={isOverLimit || isNearLimit ? 'search-length-hint' : undefined}
            aria-label="Search companies by registered name, former name, or CIN"
            className={`h-10 w-full rounded border bg-surface pl-9 pr-9 text-sm text-ink placeholder:text-ink-muted transition-colors focus:outline-none ${
              isOverLimit
                ? 'border-amber-500 focus:border-amber-600'
                : 'border-line hover:border-line-strong focus:border-teal'
            }`}
          />
          {value ? (
            <button
              type="button"
              onClick={onClearQuery}
              aria-label="Clear search query"
              className="absolute right-1.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded text-ink-muted transition-colors hover:bg-canvas hover:text-ink"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:flex md:shrink-0 md:items-center">
          <select
            id="state-filter"
            value={filters.state || ''}
            disabled={disabled}
            aria-label="Filter by state"
            onChange={(e) =>
              onFilterChange({
                ...filters,
                state: e.target.value || undefined,
              })
            }
            className="h-10 w-full rounded border border-line bg-surface px-2.5 text-sm text-ink transition-colors hover:border-line-strong focus:border-teal focus:outline-none md:w-40"
          >
            <option value="">All states</option>
            {states.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>

          <select
            id="status-filter"
            value={filters.status || ''}
            disabled={disabled}
            aria-label="Filter by company status"
            onChange={(e) =>
              onFilterChange({
                ...filters,
                status: e.target.value || undefined,
              })
            }
            className="h-10 w-full rounded border border-line bg-surface px-2.5 text-sm text-ink transition-colors hover:border-line-strong focus:border-teal focus:outline-none md:w-40"
          >
            <option value="">All statuses</option>
            {statuses.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="submit"
            disabled={disabled}
            className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded bg-teal px-4 text-sm font-medium text-white transition-colors hover:bg-teal-hover disabled:cursor-not-allowed disabled:opacity-60 md:flex-initial"
          >
            <Search className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Search</span>
          </button>

          {hasAnyInput ? (
            <button
              type="button"
              onClick={onClearAll}
              className="inline-flex h-10 shrink-0 items-center justify-center gap-1 rounded border border-line bg-surface px-3 text-xs font-medium text-ink-muted transition-colors hover:border-line-strong hover:text-ink"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          ) : null}
        </div>
      </div>

      {isOverLimit || isNearLimit ? (
        <p
          id="search-length-hint"
          className={`mt-2 flex items-center gap-1.5 text-xs font-medium ${
            isOverLimit ? 'text-amber-800' : 'text-ink-muted'
          }`}
          role={isOverLimit ? 'alert' : undefined}
        >
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {isOverLimit
            ? `Query is ${trimmedLen} characters (maximum ${MAX_QUERY_LENGTH}). Shorten it to search.`
            : `${trimmedLen}/${MAX_QUERY_LENGTH} characters used.`}
        </p>
      ) : null}
    </form>
  )
}
