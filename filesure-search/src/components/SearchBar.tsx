import type { FormEvent } from 'react'
import { Search, X, SlidersHorizontal } from 'lucide-react'
import type { SearchFilters } from '../search/useSearch'

export interface SearchBarProps {
  value: string
  filters: SearchFilters
  states: string[]
  statuses: string[]
  disabled?: boolean
  onChange: (value: string) => void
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
  onSubmit,
  onFilterChange,
  onClearAll,
}: SearchBarProps) {
  const hasFilters = Boolean(filters.state || filters.status)
  const hasAnyInput = Boolean(value.trim() || hasFilters)

  function handleFormSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    onSubmit()
  }

  return (
    <form
      onSubmit={handleFormSubmit}
      className="w-full rounded-2xl border border-line bg-surface p-3 shadow-sm sm:p-4"
      role="search"
      aria-label="Company search form"
    >
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <div className="relative min-w-0 flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-muted"
            aria-hidden="true"
          />
          <input
            id="search-input"
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Company name, former name, or CIN..."
            disabled={disabled}
            autoComplete="off"
            aria-label="Search companies by registered name, former name, or CIN"
            className="h-12 w-full rounded-xl border border-line bg-canvas pl-11 pr-10 text-sm text-ink placeholder:text-ink-muted transition-colors hover:border-line-strong focus:border-brand focus:bg-surface focus:outline-none sm:text-base"
          />
          {value ? (
            <button
              type="button"
              onClick={() => onChange('')}
              aria-label="Clear search query"
              className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-line/70 hover:text-ink"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        <button
          type="submit"
          disabled={disabled}
          className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-brand px-6 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-60 sm:text-base"
        >
          <Search className="h-4 w-4" aria-hidden="true" />
          <span>Search</span>
        </button>
      </div>

      <div className="mt-3 flex flex-col gap-2.5 border-t border-line pt-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-ink-muted">
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            Filters
          </span>

          <div className="grid grid-cols-1 gap-2 sm:flex sm:items-center">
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
              className="h-9 w-full rounded-lg border border-line bg-surface px-3 text-sm text-ink transition-colors hover:border-line-strong focus:border-brand focus:outline-none sm:w-48"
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
              className="h-9 w-full rounded-lg border border-line bg-surface px-3 text-sm text-ink transition-colors hover:border-line-strong focus:border-brand focus:outline-none sm:w-48"
            >
              <option value="">All statuses</option>
              {statuses.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
        </div>

        {hasAnyInput ? (
          <button
            type="button"
            onClick={onClearAll}
            className="inline-flex items-center justify-center gap-1 self-start rounded-lg px-2.5 py-1.5 text-xs font-medium text-ink-muted transition-colors hover:bg-canvas hover:text-navy sm:self-auto"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            Reset all
          </button>
        ) : null}
      </div>
    </form>
  )
}
