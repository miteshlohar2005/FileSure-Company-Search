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
  Sparkles,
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

function getMatchBadge(matchType: string): { label: string; className: string } {
  switch (matchType) {
    case 'exact_company_number':
      return {
        label: 'Exact CIN',
        className: 'border-navy/20 bg-navy/10 text-navy',
      }
    case 'exact_current_name':
      return {
        label: 'Exact Name',
        className: 'border-blue-200 bg-blue-50 text-brand',
      }
    case 'exact_former_name':
      return {
        label: 'Former Name',
        className: 'border-indigo-200 bg-indigo-50 text-indigo-700',
      }
    case 'prefix_token':
      return {
        label: 'Prefix Match',
        className: 'border-sky-200 bg-sky-50 text-sky-800',
      }
    case 'filter_only':
      return {
        label: 'Filtered',
        className: 'border-slate-200 bg-slate-100 text-slate-700',
      }
    default:
      return {
        label: 'Close Match',
        className: 'border-violet-200 bg-violet-50 text-violet-700',
      }
  }
}

function HighlightedText({ text, query }: { text: string; query: string }) {
  const segments = getHighlightSegments(text, query)
  return (
    <>
      {segments.map((seg, idx) =>
        seg.matched ? (
          <mark
            key={`${idx}-${seg.text}`}
            className="rounded-sm bg-blue-100 px-0.5 font-semibold text-navy"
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
  const matchBadge = getMatchBadge(matchType)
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
      className={`flex h-full min-w-0 flex-col rounded-xl border bg-surface p-4 shadow-xs transition-all sm:p-5 ${
        isSelectedForCompare
          ? 'border-brand ring-1 ring-brand/30'
          : 'border-line hover:border-brand/50 hover:shadow-md'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span
          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusMeta.classes}`}
        >
          <StatusIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {company.status}
        </span>

        <div className="flex flex-wrap items-center gap-1.5">
          {isBestMatch ? (
            <span
              className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-brand"
              aria-label="Highest-ranked approximate match for this search"
            >
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              Best match
            </span>
          ) : null}
          <span
            className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${matchBadge.className}`}
          >
            {matchBadge.label}
          </span>
        </div>
      </div>

      <h3 className="mt-3 break-words text-base font-semibold leading-snug text-ink sm:text-[17px]">
        <HighlightedText text={company.name} query={query} />
      </h3>

      {duplicateInfo ? (
        <p className="mt-1.5 inline-flex w-fit items-center rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800">
          Duplicate name · {duplicateInfo.index} of {duplicateInfo.total}
        </p>
      ) : null}

      <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg border border-line bg-canvas px-3 py-2">
        <div className="min-w-0 flex-1">
          <span className="block text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
            Company Number (CIN)
          </span>
          <span className="block break-all font-mono text-xs font-semibold tabular-nums text-navy sm:text-[13px]">
            {company.company_number}
          </span>
        </div>
        <button
          type="button"
          onClick={handleCopyCin}
          aria-label={`Copy company number ${company.company_number}`}
          className={`inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
            copyState === 'copied'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
              : copyState === 'error'
                ? 'border-red-200 bg-red-50 text-red-700'
                : 'border-line bg-surface text-ink-muted hover:border-brand/40 hover:text-brand'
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
        <div className="mt-3 flex items-start gap-2 rounded-lg border border-indigo-100 bg-indigo-50/60 px-3 py-2 text-xs text-indigo-900">
          <History className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-600" aria-hidden="true" />
          <span className="min-w-0 break-words">
            <span className="font-semibold">Formerly:</span>{' '}
            <HighlightedText text={company.old_name} query={query} />
          </span>
        </div>
      ) : null}

      <dl className="mt-3.5 grid grid-cols-1 gap-2 text-xs text-ink-muted sm:grid-cols-2">
        <div className="flex items-center gap-1.5">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-ink-muted" aria-hidden="true" />
          <dt className="sr-only">State</dt>
          <dd className="truncate font-medium text-ink">{company.state}</dd>
        </div>

        <div className="flex items-center gap-1.5">
          <Calendar className="h-3.5 w-3.5 shrink-0 text-ink-muted" aria-hidden="true" />
          <dt className="sr-only">Incorporated</dt>
          <dd className="tabular-nums font-medium text-ink">
            {formatIncorporationDate(company.incorporated)}
          </dd>
        </div>

        <div className="flex items-center gap-1.5 sm:col-span-2">
          <IndianRupee className="h-3.5 w-3.5 shrink-0 text-ink-muted" aria-hidden="true" />
          <dt className="text-ink-muted">Paid-up capital:</dt>
          <dd className="tabular-nums font-semibold text-navy">
            {formatInrCurrency(company.paid_up_capital_inr)}
          </dd>
        </div>
      </dl>

      <div className="mt-auto pt-3">
        <div className="flex items-center justify-between gap-2 border-t border-line pt-2.5">
          <div className="flex min-w-0 items-start gap-1.5 text-[11px] leading-relaxed text-ink-muted">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" aria-hidden="true" />
            <span className="min-w-0 break-words">{explanation}</span>
          </div>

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
              className={`inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                isSelectedForCompare
                  ? 'border-brand bg-brand text-white hover:bg-brand-hover'
                  : 'border-line bg-surface text-navy hover:border-brand/50 hover:text-brand disabled:cursor-not-allowed disabled:opacity-50'
              }`}
            >
              <Scale className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isSelectedForCompare ? 'Added' : 'Compare'}</span>
            </button>
          ) : null}
        </div>
      </div>
    </article>
  )
}
