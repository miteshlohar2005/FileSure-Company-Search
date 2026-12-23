import { useEffect } from 'react'
import { Search, Database, Scale, X } from 'lucide-react'
import type { DatasetStats } from '../types/company'
import { MAX_COMPARE_ITEMS } from '../utils/resultPresentation'

export type WorkspaceSection = 'search' | 'overview'

export interface SidebarProps {
  activeSection: WorkspaceSection
  stats: DatasetStats
  compareCount: number
  isMobileOpen: boolean
  onSelectSearch: () => void
  onSelectOverview: () => void
  onOpenCompare: () => void
  onCloseMobile: () => void
}

function SidebarContent({
  activeSection,
  stats,
  compareCount,
  onSelectSearch,
  onSelectOverview,
  onOpenCompare,
}: Omit<SidebarProps, 'isMobileOpen' | 'onCloseMobile'>) {
  const navItems = [
    {
      id: 'search' as const,
      label: 'Company Search',
      icon: Search,
      active: activeSection === 'search',
      onClick: onSelectSearch,
      meta: null as string | null,
    },
    {
      id: 'overview' as const,
      label: 'Dataset Overview',
      icon: Database,
      active: activeSection === 'overview',
      onClick: onSelectOverview,
      meta: null as string | null,
    },
    {
      id: 'compare' as const,
      label: 'Compare Companies',
      icon: Scale,
      active: false,
      onClick: onOpenCompare,
      meta: `${compareCount}/${MAX_COMPARE_ITEMS}`,
    },
  ]

  const compactStats = [
    { label: 'Records', value: stats.totalRecords },
    { label: 'Unique Names', value: stats.uniqueNames },
    { label: 'Former Names', value: stats.recordsWithOldName },
    { label: 'States / UTs', value: stats.statesCount },
    { label: 'Statuses', value: stats.statusesCount },
  ]

  return (
    <div className="flex h-full flex-col justify-between">
      <div>
        <div className="px-3 pb-1.5 pt-4">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
            Workspace
          </p>
        </div>

        <nav className="space-y-0.5 px-2" aria-label="Workspace navigation">
          {navItems.map((item) => {
            const Icon = item.icon
            return (
              <button
                key={item.id}
                type="button"
                onClick={item.onClick}
                aria-current={item.active ? 'page' : undefined}
                className={`flex min-h-[38px] w-full items-center justify-between gap-2 rounded-md border px-2.5 py-2 text-left text-[13px] transition-colors ${
                  item.active
                    ? 'border-teal-border bg-teal-soft font-semibold text-teal'
                    : 'border-transparent font-medium text-ink hover:bg-surface-alt'
                }`}
              >
                <span className="flex items-center gap-2 whitespace-nowrap">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${item.active ? 'text-teal' : 'text-ink-muted'}`}
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                </span>
                {item.meta ? (
                  <span
                    className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums ${
                      compareCount > 0
                        ? 'bg-teal text-white'
                        : 'bg-canvas text-ink-muted'
                    }`}
                  >
                    {item.meta}
                  </span>
                ) : null}
              </button>
            )
          })}
        </nav>

        <div className="mx-3 my-4 border-t border-line" />

        <section className="px-3" aria-label="Compact dataset statistics">
          <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
            Registry Summary
          </p>
          <dl className="divide-y divide-line rounded-md border border-line bg-surface-alt">
            {compactStats.map((stat) => (
              <div key={stat.label} className="flex items-center justify-between gap-2 px-2.5 py-1.5">
                <dt className="text-xs text-ink-muted">{stat.label}</dt>
                <dd className="font-mono text-xs font-semibold tabular-nums text-ink">
                  {stat.value.toLocaleString('en-IN')}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      </div>

      <div className="border-t border-line px-3 py-3 text-[11px] leading-snug text-ink-muted">
        <p className="font-medium text-ink">Local Registry Mode</p>
        <p className="mt-0.5">Fictional demonstration dataset. All queries run in-browser.</p>
      </div>
    </div>
  )
}

export function Sidebar(props: SidebarProps) {
  const { isMobileOpen, onCloseMobile } = props

  useEffect(() => {
    if (!isMobileOpen) return
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onCloseMobile()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isMobileOpen, onCloseMobile])

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside
        className="hidden w-60 shrink-0 border-r border-line bg-surface lg:sticky lg:top-12 lg:block lg:h-[calc(100vh-3rem)]"
        aria-label="Sidebar"
      >
        <SidebarContent
          activeSection={props.activeSection}
          stats={props.stats}
          compareCount={props.compareCount}
          onSelectSearch={props.onSelectSearch}
          onSelectOverview={props.onSelectOverview}
          onOpenCompare={props.onOpenCompare}
        />
      </aside>

      {/* Mobile slide-over navigation drawer */}
      {isMobileOpen ? (
        <div
          className="fixed inset-0 z-40 flex bg-navy/45 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Workspace navigation drawer"
          onClick={(e) => {
            if (e.target === e.currentTarget) onCloseMobile()
          }}
        >
          <div className="flex h-full w-64 max-w-[82vw] flex-col border-r border-line bg-surface shadow-xl">
            <div className="flex h-12 items-center justify-between border-b border-line bg-navy px-3 text-white">
              <span className="text-xs font-semibold uppercase tracking-wide">Navigation</span>
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Close navigation menu"
                className="inline-flex h-8 w-8 items-center justify-center rounded border border-white/20 text-white hover:bg-white/10"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              <SidebarContent
                activeSection={props.activeSection}
                stats={props.stats}
                compareCount={props.compareCount}
                onSelectSearch={() => {
                  props.onSelectSearch()
                  onCloseMobile()
                }}
                onSelectOverview={() => {
                  props.onSelectOverview()
                  onCloseMobile()
                }}
                onOpenCompare={() => {
                  props.onOpenCompare()
                  onCloseMobile()
                }}
              />
            </div>
          </div>
        </div>
      ) : null}
    </>
  )
}
