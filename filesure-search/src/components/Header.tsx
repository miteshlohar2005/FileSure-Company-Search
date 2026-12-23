export interface HeaderProps {
  totalRecords?: number
  onReset?: () => void
}

export function Header({ totalRecords, onReset }: HeaderProps) {
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-surface/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <button
          type="button"
          onClick={onReset}
          className="flex min-w-0 items-center gap-3 rounded-lg text-left transition-opacity hover:opacity-85"
          aria-label="FileSure home"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-navy shadow-sm">
            <svg
              className="h-5 w-5"
              viewBox="0 0 36 36"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M10 10.5C10 9.67157 10.6716 9 11.5 9H21L26 14V25.5C26 26.3284 25.3284 27 24.5 27H11.5C10.6716 27 10 26.3284 10 25.5V10.5Z"
                fill="#FFFFFF"
                fillOpacity="0.16"
                stroke="#FFFFFF"
                strokeWidth="1.9"
                strokeLinejoin="round"
              />
              <path
                d="M20.5 9V14.5H26"
                stroke="#FFFFFF"
                strokeWidth="1.9"
                strokeLinejoin="round"
              />
              <circle cx="17" cy="19.5" r="3.4" stroke="#60A5FA" strokeWidth="2.1" />
              <path
                d="M19.5 22L22 24.5"
                stroke="#93C5FD"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            </svg>
          </span>
          <span className="min-w-0">
            <span className="block truncate text-base font-bold tracking-tight text-navy sm:text-lg">
              FileSure
            </span>
            <span className="block truncate text-xs font-medium text-ink-muted">
              Company Intelligence
            </span>
          </span>
        </button>

        <div className="flex shrink-0 items-center gap-2">
          {typeof totalRecords === 'number' && totalRecords > 0 ? (
            <span className="hidden items-center gap-1.5 rounded-full border border-line bg-canvas px-3 py-1 text-xs font-medium text-navy sm:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
              {totalRecords.toLocaleString('en-IN')} indexed records
            </span>
          ) : null}
          <span className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-brand">
            Demo
          </span>
        </div>
      </div>
    </header>
  )
}
