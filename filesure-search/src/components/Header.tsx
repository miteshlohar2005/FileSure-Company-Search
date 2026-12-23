import { Menu } from 'lucide-react'

export interface HeaderProps {
  onReset?: () => void
  onOpenMenu?: () => void
}

export function Header({ onReset, onOpenMenu }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 h-12 border-b border-navy-deep bg-navy text-white">
      <div className="flex h-full items-center justify-between gap-3 px-3 sm:px-4">
        <div className="flex min-w-0 items-center gap-2.5">
          {onOpenMenu ? (
            <button
              type="button"
              onClick={onOpenMenu}
              aria-label="Open navigation menu"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded border border-white/15 bg-white/5 text-slate-100 transition-colors hover:bg-white/15 lg:hidden"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : null}

          <button
            type="button"
            onClick={onReset}
            className="flex min-w-0 items-center gap-2.5 rounded text-left transition-opacity hover:opacity-90"
            aria-label="FileSure home"
          >
            <svg
              className="h-6 w-6 shrink-0"
              viewBox="0 0 36 36"
              fill="none"
              aria-hidden="true"
            >
              <rect
                x="4"
                y="4"
                width="16"
                height="28"
                rx="2"
                fill="#FFFFFF"
                fillOpacity="0.14"
                stroke="#FFFFFF"
                strokeWidth="2"
              />
              <path
                d="M8.5 11H15.5M8.5 16.5H14M8.5 22H12.5"
                stroke="#FFFFFF"
                strokeWidth="1.9"
                strokeLinecap="round"
              />
              <circle
                cx="23.5"
                cy="22"
                r="5.5"
                fill="#142B40"
                stroke="#5EEAD4"
                strokeWidth="2.3"
              />
              <path
                d="M27.6 26.1L32 30.5"
                stroke="#5EEAD4"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            </svg>

            <span className="truncate text-sm font-semibold tracking-tight text-white">
              FileSure
            </span>
            <span className="hidden h-4 w-px bg-white/20 sm:block" aria-hidden="true" />
            <span className="hidden truncate text-xs font-normal text-slate-200 sm:block">
              Company Research Workspace
            </span>
          </button>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <span className="rounded border border-white/20 bg-white/10 px-2 py-0.5 text-[11px] font-medium tracking-wide text-slate-100">
            Demo Dataset
          </span>
        </div>
      </div>
    </header>
  )
}
