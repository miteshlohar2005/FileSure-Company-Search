import { useState } from 'react'
import {
  Copy,
  Check,
  CheckCircle2,
  Ban,
  GitMerge,
  AlertTriangle,
  AlertCircle,
  MapPin,
  Calendar,
  IndianRupee,
  History,
  Info,
  Scale,
} from 'lucide-react'
import type { SearchFilters, SearchResultItem } from '../search/useSearch'
import type { Company, CompanyStatus } from '../types/company'
import {
  formatIncorporationDate,
  formatInrCurrency,
  getFriendlyExplanation,
  getHighlightSegments,
} from '../utils/resultPresentation'

export interface CompanyCardProps {
  item: SearchResultItem
  query: string
  filters: SearchFilters
  isBestMatch?: boolean
  duplicateInfo?: { index: number; total: number }
  isSelectedForCompare?: boolean
  compareDisabled?: boolean
  onToggleCompare?: (company: Company) => void
}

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

function getMatchLabel(matchType: string): string {
  switch (matchType) {
    case 'exact_company_number':
      return 'Exact CIN'
    case 'exact_current_name':
      return 'Exact Name'
    case 'exact_former_name':
      return 'Former Name'
    case 'prefix_token':
      return 'Prefix'
    case 'filter_only':
      return 'Filtered'
    default:
      return 'Close Match'
  }
}

function HighlightedText({ text, query }: { text: string; query: string }) {
  const segments = getHighlightSegments(text, query, { ignoreLegalSuffixes: true })
  return (
    <>
      {segments.map((seg, idx) =>
        seg.matched ? (
          <mark
            key={`${idx}-${seg.text}`}
            className="rounded-xs bg-teal-soft px-0.5 font-semibold text-navy underline decoration-teal/40 underline-offset-2"
          >
            {seg.text}
          </mark>
        ) : (
          <span key={`${idx}-${seg.text}`}>{seg.text}</span>
        )
      )}
    </>
  )
}

export function CompanyCard({
  item,
  query,
  filters,
  isBestMatch = false,
  duplicateInfo,
  isSelectedForCompare = false,
  compareDisabled = false,
  onToggleCompare,
}: CompanyCardProps) {
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'error'>('idle')
  const { company, matchType } = item
  const explanation = getFriendlyExplanation(item, query, filters)

  async function handleCopyCin() {
    let success = false
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(company.company_number)
        success = true
      } else {
        throw new Error('Clipboard API unavailable')
      }
    } catch {
      try {
        const textarea = document.createElement('textarea')
        textarea.value = company.company_number
        textarea.setAttribute('readonly', '')
        textarea.style.position = 'fixed'
        textarea.style.opacity = '0'
        document.body.appendChild(textarea)
        textarea.select()
        success = document.execCommand('copy')
        document.body.removeChild(textarea)
      } catch {
        success = false
      }
    }

    setCopyState(success ? 'copied' : 'error')
    window.setTimeout(() => setCopyState('idle'), 2200)
  }

  const statusMeta = getStatusMeta(company.status)
  const StatusIcon = statusMeta.Icon

  return (
    <article
      className={`flex h-full min-w-0 flex-col rounded-md border bg-surface p-4 shadow-[0_1px_2px_rgba(20,43,64,0.04)] transition-colors ${
        isSelectedForCompare
          ? 'border-teal ring-1 ring-teal/30'
          : 'border-line hover:border-line-strong'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span
          className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-medium ${statusMeta.classes}`}
        >
          <StatusIcon className="h-3 w-3 shrink-0" aria-hidden="true" />
          {company.status}
        </span>

        <div className="flex flex-wrap items-center gap-1.5">
          {isBestMatch ? (
            <span
              className="rounded border border-teal-border bg-teal-soft px-1.5 py-0.5 text-[11px] font-semibold text-teal"
              aria-label="Highest-ranked approximate match for this search"
            >
              Best match
            </span>
          ) : null}
          <span className="rounded border border-line bg-canvas px-1.5 py-0.5 text-[11px] font-medium text-ink-muted">
            {getMatchLabel(matchType)}
          </span>
        </div>
      </div>

      <h3 className="mt-2.5 break-words text-[15px] font-semibold leading-snug text-ink">
        <HighlightedText text={company.name} query={query} />
      </h3>

      {duplicateInfo ? (
        <p className="mt-1.5 inline-flex w-fit items-center rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[11px] font-medium text-amber-800">
          Duplicate name · {duplicateInfo.index} of {duplicateInfo.total}
        </p>
      ) : null}

      <div className="mt-2.5 flex flex-wrap items-center gap-2 rounded border border-line bg-surface-alt px-2.5 py-2">
        <div className="min-w-0 flex-1">
          <span className="block text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
            CIN
          </span>
          <span className="block break-all font-mono text-xs font-semibold tabular-nums text-navy">
            {company.company_number}
          </span>
        </div>
        <button
          type="button"
          onClick={handleCopyCin}
          aria-label={`Copy company number ${company.company_number}`}
          className={`inline-flex min-h-[32px] shrink-0 items-center gap-1 rounded border px-2 py-1 text-[11px] font-medium transition-colors ${
            copyState === 'copied'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
              : copyState === 'error'
                ? 'border-red-200 bg-red-50 text-red-700'
                : 'border-line bg-surface text-ink-muted hover:border-teal/50 hover:text-teal'
          }`}
        >
          {copyState === 'copied' ? (
            <>
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Copied</span>
            </>
          ) : copyState === 'error' ? (
            <>
              <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Failed</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Copy</span>
            </>
          )}
        </button>
        <span className="sr-only" role="status" aria-live="polite">
          {copyState === 'copied'
            ? `Copied ${company.company_number} to clipboard`
            : copyState === 'error'
              ? `Could not copy ${company.company_number}. Please copy it manually.`
              : ''}
        </span>
      </div>

      {company.old_name ? (
        <p className="mt-2.5 flex items-start gap-1.5 rounded border border-line bg-surface-alt px-2.5 py-1.5 text-xs text-ink">
          <History className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-muted" aria-hidden="true" />
          <span className="min-w-0 break-words">
            <span className="font-medium text-ink-muted">Formerly:</span>{' '}
            <HighlightedText text={company.old_name} query={query} />
          </span>
        </p>
      ) : null}

      <dl className="mt-3 grid grid-cols-1 gap-1.5 text-xs text-ink-muted sm:grid-cols-2">
        <div className="flex items-center gap-1.5">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-ink-muted" aria-hidden="true" />
          <dt className="sr-only">State</dt>
          <dd className="truncate font-medium text-ink">{company.state}</dd>
        </div>

        <div className="flex items-center gap-1.5">
          <Calendar className="h-3.5 w-3.5 shrink-0 text-ink-muted" aria-hidden="true" />
          <dt className="sr-only">Incorporated</dt>
          <dd className="font-mono tabular-nums text-ink">
            {formatIncorporationDate(company.incorporated)}
          </dd>
        </div>

        <div className="flex items-center gap-1.5 sm:col-span-2">
          <IndianRupee className="h-3.5 w-3.5 shrink-0 text-ink-muted" aria-hidden="true" />
          <dt className="text-ink-muted">Paid-up capital:</dt>
          <dd className="font-mono font-semibold tabular-nums text-navy">
            {formatInrCurrency(company.paid_up_capital_inr)}
          </dd>
        </div>
      </dl>

      <div className="mt-auto pt-3">
        <div className="flex items-center justify-between gap-2 border-t border-line pt-2.5">
          <p className="flex min-w-0 items-start gap-1.5 text-[11px] leading-snug text-ink-muted">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal" aria-hidden="true" />
            <span className="min-w-0 break-words">{explanation}</span>
          </p>

          {onToggleCompare ? (
            <button
              type="button"
              onClick={() => onToggleCompare(company)}
              disabled={!isSelectedForCompare && compareDisabled}
              aria-pressed={isSelectedForCompare}
              aria-label={
                isSelectedForCompare
                  ? `Remove ${company.name} (${company.company_number}) from comparison`
                  : compareDisabled
                    ? 'Maximum 3 companies selected for comparison'
                    : `Add ${company.name} (${company.company_number}) to comparison`
              }
              title={
                !isSelectedForCompare && compareDisabled
                  ? 'You can compare up to 3 companies at a time'
                  : undefined
              }
              className={`inline-flex min-h-[32px] shrink-0 items-center gap-1 rounded border px-2 py-1 text-[11px] font-medium transition-colors ${
                isSelectedForCompare
                  ? 'border-teal bg-teal text-white hover:bg-teal-hover'
                  : 'border-line bg-surface text-ink hover:border-teal hover:text-teal disabled:cursor-not-allowed disabled:opacity-50'
              }`}
            >
              <Scale className="h-3 w-3" aria-hidden="true" />
              <span>{isSelectedForCompare ? 'Added' : 'Compare'}</span>
            </button>
          ) : null}
        </div>
      </div>
    </article>
  )
}
