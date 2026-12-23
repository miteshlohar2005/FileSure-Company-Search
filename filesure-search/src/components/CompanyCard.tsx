import { useState } from 'react'
import { Copy, Check, MapPin, Calendar, IndianRupee, History, Info } from 'lucide-react'
import type { SearchResultItem } from '../search/useSearch'
import type { CompanyStatus } from '../types/company'

export interface CompanyCardProps {
  item: SearchResultItem
  duplicateInfo?: { index: number; total: number }
}

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
})

const dateFormatter = new Intl.DateTimeFormat('en-IN', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
})

function formatIncorporationDate(isoDate: string): string {
  const parsed = new Date(`${isoDate}T00:00:00`)
  if (Number.isNaN(parsed.getTime())) return isoDate
  return dateFormatter.format(parsed)
}

function getStatusClasses(status: CompanyStatus): string {
  switch (status) {
    case 'Active':
      return 'border-emerald-200 bg-emerald-50 text-emerald-800'
    case 'Strike Off':
      return 'border-slate-200 bg-slate-100 text-slate-700'
    case 'Amalgamated':
      return 'border-blue-200 bg-blue-50 text-blue-800'
    case 'Under Liquidation':
      return 'border-amber-200 bg-amber-50 text-amber-800'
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
        label: 'Fuzzy Match',
        className: 'border-violet-200 bg-violet-50 text-violet-700',
      }
  }
}

export function CompanyCard({ item, duplicateInfo }: CompanyCardProps) {
  const [copied, setCopied] = useState(false)
  const { company, matchType, metadata } = item
  const matchBadge = getMatchBadge(matchType)

  async function handleCopyCin() {
    try {
      await navigator.clipboard.writeText(company.company_number)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      const textarea = document.createElement('textarea')
      textarea.value = company.company_number
      textarea.style.position = 'fixed'
      textarea.style.opacity = '0'
      document.body.appendChild(textarea)
      textarea.select()
      document.execCommand('copy')
      document.body.removeChild(textarea)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    }
  }

  return (
    <article className="flex h-full min-w-0 flex-col rounded-xl border border-line bg-surface p-4 shadow-xs transition-all hover:border-brand/50 hover:shadow-md sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <span
          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getStatusClasses(company.status)}`}
        >
          {company.status}
        </span>

        <span
          className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${matchBadge.className}`}
        >
          {matchBadge.label}
        </span>
      </div>

      <h3 className="mt-3 text-base font-semibold leading-snug text-ink sm:text-[17px]">
        {company.name}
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
          className={`inline-flex shrink-0 items-center gap-1 rounded-md border px-2 py-1 text-xs font-medium transition-colors ${
            copied
              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
              : 'border-line bg-surface text-ink-muted hover:border-brand/40 hover:text-brand'
          }`}
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>

      {company.old_name ? (
        <div className="mt-3 flex items-start gap-2 rounded-lg border border-indigo-100 bg-indigo-50/60 px-3 py-2 text-xs text-indigo-900">
          <History className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-600" aria-hidden="true" />
          <span className="min-w-0 break-words">
            <span className="font-semibold">Formerly:</span> {company.old_name}
          </span>
        </div>
      ) : null}

      <dl className="mt-4 grid grid-cols-1 gap-2 text-xs text-ink-muted sm:grid-cols-2">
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
            {inrFormatter.format(company.paid_up_capital_inr)}
          </dd>
        </div>
      </dl>

      <div className="mt-auto pt-3">
        <div className="flex items-start gap-1.5 border-t border-line pt-2.5 text-[11px] leading-relaxed text-ink-muted">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" aria-hidden="true" />
          <span className="min-w-0 break-words">{metadata.explanation}</span>
        </div>
      </div>
    </article>
  )
}
