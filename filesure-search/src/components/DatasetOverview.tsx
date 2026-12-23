import { useMemo } from 'react'
import { ArrowRight } from 'lucide-react'
import type { Company, DatasetStats } from '../types/company'

export interface DatasetOverviewProps {
  companies: Company[]
  stats: DatasetStats
  onFilterByState: (state: string) => void
  onFilterByStatus: (status: string) => void
  onSearchName: (name: string) => void
}

export function DatasetOverview({
  companies,
  stats,
  onFilterByState,
  onFilterByStatus,
  onSearchName,
}: DatasetOverviewProps) {
  const statusRows = useMemo(() => {
    const map = new Map<string, number>()
    for (const c of companies) {
      map.set(c.status, (map.get(c.status) ?? 0) + 1)
    }
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1])
  }, [companies])

  const stateRows = useMemo(() => {
    const map = new Map<string, number>()
    for (const c of companies) {
      map.set(c.state, (map.get(c.state) ?? 0) + 1)
    }
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1])
  }, [companies])

  const topDuplicates = useMemo(() => {
    const map = new Map<string, number>()
    for (const c of companies) {
      map.set(c.name, (map.get(c.name) ?? 0) + 1)
    }
    return Array.from(map.entries())
      .filter(([, count]) => count > 1)
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 8)
  }, [companies])

  const metrics = [
    { label: 'Total Records', value: stats.totalRecords },
    { label: 'Unique CINs', value: stats.uniqueCompanyNumbers },
    { label: 'Unique Names', value: stats.uniqueNames },
    { label: 'With Former Name', value: stats.recordsWithOldName },
    { label: 'States / UTs', value: stats.statesCount },
    { label: 'Statuses', value: stats.statusesCount },
  ]

  const total = Math.max(stats.totalRecords, 1)

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-ink sm:text-2xl">
          Dataset Overview
        </h1>
        <p className="mt-1 text-sm text-ink-subtle">
          Live breakdown calculated from all {stats.totalRecords.toLocaleString('en-IN')} fictional
          sample records in <code className="font-mono text-xs">companies.csv</code>. Click any
          row to filter the directory.
        </p>
      </div>

      <dl className="grid grid-cols-2 divide-x divide-y divide-line overflow-hidden rounded-md border border-line bg-surface sm:grid-cols-3 lg:grid-cols-6 lg:divide-y-0">
        {metrics.map((m) => (
          <div key={m.label} className="px-3.5 py-3">
            <dt className="text-[11px] font-medium text-ink-muted">{m.label}</dt>
            <dd className="mt-0.5 font-mono text-xl font-semibold tabular-nums text-navy">
              {m.value.toLocaleString('en-IN')}
            </dd>
          </div>
        ))}
      </dl>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="overflow-hidden rounded-md border border-line bg-surface">
          <div className="border-b border-line bg-surface-alt px-4 py-2.5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-ink">
              Status Distribution
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-line text-[11px] font-medium text-ink-muted">
                  <th scope="col" className="px-4 py-2">Status</th>
                  <th scope="col" className="w-36 px-3 py-2">Share</th>
                  <th scope="col" className="px-4 py-2 text-right">Records</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {statusRows.map(([status, count]) => {
                  const pct = ((count / total) * 100).toFixed(1)
                  return (
                    <tr key={status} className="hover:bg-surface-alt">
                      <td className="px-4 py-2">
                        <button
                          type="button"
                          onClick={() => onFilterByStatus(status)}
                          className="inline-flex items-center gap-1 font-medium text-ink hover:text-teal hover:underline"
                        >
                          {status}
                          <ArrowRight className="h-3 w-3 text-ink-muted" aria-hidden="true" />
                        </button>
                      </td>
                      <td className="px-3 py-2">
                        <div className="flex items-center gap-2">
                          <div className="h-1.5 flex-1 overflow-hidden rounded-xs bg-canvas">
                            <div
                              className="h-full bg-teal"
                              style={{ width: `${pct}%` }}
                              aria-hidden="true"
                            />
                          </div>
                          <span className="w-10 text-right font-mono text-[11px] tabular-nums text-ink-muted">
                            {pct}%
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-2 text-right font-mono font-semibold tabular-nums text-navy">
                        {count}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </section>

        <section className="overflow-hidden rounded-md border border-line bg-surface">
          <div className="border-b border-line bg-surface-alt px-4 py-2.5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-ink">
              Most Frequent Duplicate Names
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-line text-[11px] font-medium text-ink-muted">
                  <th scope="col" className="px-4 py-2">Registered Name</th>
                  <th scope="col" className="px-4 py-2 text-right">Records</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {topDuplicates.map(([name, count]) => (
                  <tr key={name} className="hover:bg-surface-alt">
                    <td className="px-4 py-2">
                      <button
                        type="button"
                        onClick={() => onSearchName(name)}
                        className="inline-flex items-center gap-1 text-left font-medium text-ink hover:text-teal hover:underline"
                      >
                        <span className="truncate">{name}</span>
                        <ArrowRight className="h-3 w-3 shrink-0 text-ink-muted" aria-hidden="true" />
                      </button>
                    </td>
                    <td className="px-4 py-2 text-right font-mono font-semibold tabular-nums text-navy">
                      {count}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <section className="overflow-hidden rounded-md border border-line bg-surface">
        <div className="border-b border-line bg-surface-alt px-4 py-2.5">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-ink">
            Records by State / Union Territory
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-line text-[11px] font-medium text-ink-muted">
                <th scope="col" className="px-4 py-2">State / UT</th>
                <th scope="col" className="w-48 px-3 py-2">Share</th>
                <th scope="col" className="px-4 py-2 text-right">Records</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {stateRows.map(([state, count]) => {
                const pct = ((count / total) * 100).toFixed(1)
                return (
                  <tr key={state} className="hover:bg-surface-alt">
                    <td className="px-4 py-2">
                      <button
                        type="button"
                        onClick={() => onFilterByState(state)}
                        className="inline-flex items-center gap-1 font-medium text-ink hover:text-teal hover:underline"
                      >
                        {state}
                        <ArrowRight className="h-3 w-3 text-ink-muted" aria-hidden="true" />
                      </button>
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-xs bg-canvas">
                          <div
                            className="h-full bg-navy/75"
                            style={{ width: `${pct}%` }}
                            aria-hidden="true"
                          />
                        </div>
                        <span className="w-10 text-right font-mono text-[11px] tabular-nums text-ink-muted">
                          {pct}%
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-2 text-right font-mono font-semibold tabular-nums text-navy">
                      {count}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
