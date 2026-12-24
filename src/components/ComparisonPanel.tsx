import { useEffect, useRef } from 'react'
import { X, Scale, Trash2, CheckCircle2, Ban, GitMerge, AlertTriangle } from 'lucide-react'
import type { Company, CompanyStatus } from '../types/company'
import {
  MAX_COMPARE_ITEMS,
  formatIncorporationDate,
  formatInrCurrency,
} from '../utils/resultPresentation'

function getStatusMeta(status: CompanyStatus): {
  classes: string
  Icon: typeof CheckCircle2
} {
  switch (status) {
    case 'Active':
      return { classes: 'border-emerald-200 bg-emerald-50 text-emerald-800', Icon: CheckCircle2 }
    case 'Strike Off':
      return { classes: 'border-slate-200 bg-slate-100 text-slate-700', Icon: Ban }
    case 'Amalgamated':
      return { classes: 'border-blue-200 bg-blue-50 text-blue-800', Icon: GitMerge }
    case 'Under Liquidation':
      return { classes: 'border-amber-200 bg-amber-50 text-amber-800', Icon: AlertTriangle }
  }
}

function isElementVisible(el: HTMLElement, boundary: HTMLElement): boolean {
  let node: HTMLElement | null = el
  while (node && node !== boundary) {
    if (node.getAttribute('aria-hidden') === 'true') return false
    const style = window.getComputedStyle(node)
    if (style.display === 'none' || style.visibility === 'hidden') return false
    node = node.parentElement
  }
  return true
}

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  const selector =
    'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
  return Array.from(container.querySelectorAll<HTMLElement>(selector)).filter((el) =>
    isElementVisible(el, container)
  )
}

export interface ComparisonBarProps {
  companies: Company[]
  onOpen: () => void
  onRemove: (companyNumber: string) => void
  onClear: () => void
}

export function ComparisonBar({ companies, onOpen, onRemove, onClear }: ComparisonBarProps) {
  if (companies.length === 0) return null

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface shadow-[0_-2px_8px_rgba(20,43,64,0.08)]"
      role="region"
      aria-label="Company comparison tray"
    >
      <div className="mx-auto flex max-w-7xl flex-col gap-2.5 px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
          <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-navy">
            <Scale className="h-4 w-4 text-teal" aria-hidden="true" />
            Compare ({companies.length}/{MAX_COMPARE_ITEMS})
          </span>

          <div className="flex min-w-0 flex-wrap gap-1.5">
            {companies.map((company) => (
              <span
                key={company.company_number}
                className="inline-flex max-w-full items-center gap-1 rounded border border-line bg-surface-alt px-2 py-1 text-xs text-ink"
              >
                <span className="max-w-[140px] truncate font-medium sm:max-w-[180px]">
                  {company.name}
                </span>
                <button
                  type="button"
                  onClick={() => onRemove(company.company_number)}
                  aria-label={`Remove ${company.name} (${company.company_number}) from comparison`}
                  className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded text-ink-muted hover:bg-line hover:text-navy"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              </span>
            ))}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onClear}
            className="inline-flex min-h-[34px] items-center justify-center gap-1 rounded border border-line bg-surface px-3 py-1 text-xs font-medium text-ink-muted transition-colors hover:border-line-strong hover:text-navy"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Clear
          </button>
          <button
            type="button"
            onClick={onOpen}
            className="inline-flex min-h-[34px] flex-1 items-center justify-center gap-1.5 rounded bg-teal px-4 py-1 text-xs font-medium text-white transition-colors hover:bg-teal-hover sm:flex-initial"
          >
            <Scale className="h-3.5 w-3.5" aria-hidden="true" />
            View Comparison
          </button>
        </div>
      </div>
    </div>
  )
}

export interface ComparisonPanelProps {
  companies: Company[]
  isOpen: boolean
  onClose: () => void
  onRemove: (companyNumber: string) => void
  onClear: () => void
}

export function ComparisonPanel({
  companies,
  isOpen,
  onClose,
  onRemove,
  onClear,
}: ComparisonPanelProps) {
  const dialogRef = useRef<HTMLDivElement>(null)
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const previouslyFocusedRef = useRef<HTMLElement | null>(null)
  const wasOpenRef = useRef(false)

  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      previouslyFocusedRef.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null
      closeButtonRef.current?.focus()
    } else if (!isOpen && wasOpenRef.current) {
      const target = previouslyFocusedRef.current
      previouslyFocusedRef.current = null
      if (target && document.contains(target)) {
        target.focus()
      }
    }
    wasOpenRef.current = isOpen
  }, [isOpen])

  useEffect(() => {
    return () => {
      if (wasOpenRef.current && previouslyFocusedRef.current) {
        const target = previouslyFocusedRef.current
        if (document.contains(target)) {
          target.focus()
        }
      }
    }
  }, [])

  useEffect(() => {
    if (!isOpen) return

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
        return
      }
      if (e.key === 'Tab' && dialogRef.current) {
        const focusable = getFocusableElements(dialogRef.current)
        if (focusable.length === 0) return
        const first = focusable[0]
        const last = focusable[focusable.length - 1]
        const active = document.activeElement
        if (e.shiftKey) {
          if (active === first || !dialogRef.current.contains(active)) {
            e.preventDefault()
            last.focus()
          }
        } else if (active === last || !dialogRef.current.contains(active)) {
          e.preventDefault()
          first.focus()
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  if (!isOpen || companies.length === 0) return null

  const rows: Array<{ label: string; render: (c: Company) => React.ReactNode }> = [
    {
      label: 'Company Number (CIN)',
      render: (c) => (
        <span className="break-all font-mono text-xs font-semibold tabular-nums text-navy">
          {c.company_number}
        </span>
      ),
    },
    {
      label: 'Former Name',
      render: (c) => (
        <span className="text-xs text-ink">
          {c.old_name ?? <span className="text-ink-muted">None recorded</span>}
        </span>
      ),
    },
    {
      label: 'State',
      render: (c) => <span className="text-xs font-medium text-ink">{c.state}</span>,
    },
    {
      label: 'Incorporated',
      render: (c) => (
        <span className="text-xs tabular-nums text-ink">
          {formatIncorporationDate(c.incorporated)}
        </span>
      ),
    },
    {
      label: 'Status',
      render: (c) => {
        const { classes, Icon } = getStatusMeta(c.status)
        return (
          <span
            className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-medium ${classes}`}
          >
            <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
            {c.status}
          </span>
        )
      },
    },
    {
      label: 'Paid-up Capital',
      render: (c) => (
        <span className="text-xs font-semibold tabular-nums text-navy">
          {formatInrCurrency(c.paid_up_capital_inr)}
        </span>
      ),
    },
  ]

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-navy/45 p-0 backdrop-blur-[1px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="comparison-dialog-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        ref={dialogRef}
        className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-t-lg border border-line bg-surface shadow-xl sm:rounded-lg"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface-alt px-4 py-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded border border-teal-border bg-teal-soft text-teal">
              <Scale className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 id="comparison-dialog-title" className="text-sm font-semibold text-navy sm:text-base">
                Compare Companies ({companies.length}/{MAX_COMPARE_ITEMS})
              </h2>
              <p className="text-[11px] text-ink-muted">
                Side-by-side record view from the local demonstration dataset.
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={onClear}
              className="inline-flex min-h-[34px] items-center gap-1 rounded border border-line bg-surface px-2.5 py-1 text-xs font-medium text-ink-muted transition-colors hover:border-line-strong hover:text-navy"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Clear all
            </button>
            <button
              ref={closeButtonRef}
              type="button"
              onClick={onClose}
              aria-label="Close comparison dialog"
              className="inline-flex h-9 w-9 items-center justify-center rounded border border-line bg-surface text-ink-muted transition-colors hover:border-line-strong hover:text-navy"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="overflow-y-auto p-4 sm:p-5">
          {companies.length === 1 ? (
            <p className="mb-4 rounded border border-teal-border bg-teal-soft px-3 py-2 text-xs text-navy">
              Select up to {MAX_COMPARE_ITEMS - 1} more companies from search results to compare
              them side by side.
            </p>
          ) : null}

          {/* Desktop side-by-side table */}
          <div className="hidden overflow-x-auto rounded-md border border-line md:block">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-line bg-canvas">
                  <th
                    scope="col"
                    className="w-44 px-4 py-3 text-xs font-semibold uppercase tracking-wide text-ink-muted"
                  >
                    Attribute
                  </th>
                  {companies.map((c) => (
                    <th key={c.company_number} scope="col" className="min-w-[180px] px-4 py-3 align-top">
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-sm font-semibold leading-snug text-navy">
                          {c.name}
                        </span>
                        <button
                          type="button"
                          onClick={() => onRemove(c.company_number)}
                          aria-label={`Remove ${c.name} (${c.company_number}) from comparison`}
                          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-ink-muted hover:bg-line/70 hover:text-navy"
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((row) => (
                  <tr key={row.label} className="align-top">
                    <th scope="row" className="bg-canvas/50 px-4 py-3 text-xs font-medium text-ink-muted">
                      {row.label}
                    </th>
                    {companies.map((c) => (
                      <td key={c.company_number} className="px-4 py-3">
                        {row.render(c)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile stacked comparison cards (zero horizontal overflow at 320px) */}
          <div className="grid grid-cols-1 gap-3 md:hidden">
            {companies.map((c) => (
              <div key={c.company_number} className="rounded-md border border-line bg-surface-alt p-3.5">
                <div className="flex items-start justify-between gap-2 border-b border-line pb-2.5">
                  <h3 className="text-sm font-semibold leading-snug text-navy">{c.name}</h3>
                  <button
                    type="button"
                    onClick={() => onRemove(c.company_number)}
                    aria-label={`Remove ${c.name} (${c.company_number}) from comparison`}
                    className="inline-flex min-h-[32px] shrink-0 items-center gap-1 rounded-md border border-line bg-surface px-2 py-1 text-[11px] font-medium text-ink-muted hover:text-navy"
                  >
                    <X className="h-3 w-3" aria-hidden="true" />
                    Remove
                  </button>
                </div>
                <dl className="mt-2.5 space-y-2">
                  {rows.map((row) => (
                    <div key={row.label} className="flex flex-col gap-0.5">
                      <dt className="text-[10px] font-semibold uppercase tracking-wide text-ink-muted">
                        {row.label}
                      </dt>
                      <dd>{row.render(c)}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
