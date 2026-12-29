'use client'

import { useMemo } from 'react'
import Link from 'next/link'
import { PlusIcon, RadarIcon, SearchIcon, XIcon } from 'lucide-react'
import { MonitorRowActions } from '@/components/monitors/monitor-row-actions'
import { StatusPill } from '@/components/monitors/status-pill'
import { TypeBadge } from '@/components/monitors/type-badge'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { formatInterval, formatMs, formatUptime, truncateUrl } from '@/lib/format'
import type { Monitor } from '@/lib/mock-data'
import { useUiStore, type StatusFilter, type TypeFilter } from '@/lib/stores/ui-store'
import { cn } from '@/lib/utils'

const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: 'ALL', label: 'All statuses' },
  { value: 'UP', label: 'Up' },
  { value: 'SUSPECTED_DOWN', label: 'Suspected down' },
  { value: 'CONFIRMED_DOWN', label: 'Confirmed down' },
  { value: 'PAUSED', label: 'Paused' },
]

const TYPE_OPTIONS: { value: TypeFilter; label: string }[] = [
  { value: 'ALL', label: 'All types' },
  { value: 'HTTP', label: 'HTTP' },
  { value: 'API', label: 'API' },
  { value: 'PING', label: 'PING' },
]

function LatencyValue({ monitor }: { monitor: Monitor }) {
  if (monitor.status === 'PAUSED' || monitor.responseTimeMs === null) {
    return <span className="font-mono text-xs text-muted-foreground">—</span>
  }
  const slow = monitor.responseTimeMs >= 800
  return (
    <span
      className={cn(
        'font-mono text-[13px] font-medium tabular-nums',
        monitor.status === 'CONFIRMED_DOWN'
          ? 'text-danger'
          : slow || monitor.status === 'SUSPECTED_DOWN'
            ? 'text-warning'
            : 'text-foreground',
      )}
    >
      {formatMs(monitor.responseTimeMs)}
    </span>
  )
}

function CodeBadge({ code }: { code: number | null }) {
  if (code === null) return <span className="font-mono text-xs text-muted-foreground">—</span>
  const tone =
    code >= 500
      ? 'border-danger/25 bg-danger/10 text-danger'
      : code >= 400
        ? 'border-warning/30 bg-warning/10 text-warning'
        : 'border-success/25 bg-success/10 text-success'
  return (
    <span className={cn('inline-flex rounded-[4px] border px-1.5 py-0.5 font-mono text-[11px] leading-4 font-medium', tone)}>
      {code}
    </span>
  )
}

function UptimeValue({ monitor }: { monitor: Monitor }) {
  const tone = monitor.uptimePct >= 99.9 ? 'text-foreground' : monitor.uptimePct >= 99 ? 'text-warning' : 'text-danger'
  return <span className={cn('font-mono text-xs tabular-nums', tone)}>{formatUptime(monitor.uptimePct)}</span>
}

const TH_CLASS =
  'px-4 py-3 text-left font-mono text-[11px] leading-4 font-normal tracking-[0.3px] text-ink-subtle uppercase'

export function MonitorsExplorer({
  monitors,
  title,
  description,
}: {
  monitors: Monitor[]
  title: string
  description: string
}) {
  const query = useUiStore((state) => state.query)
  const statusFilter = useUiStore((state) => state.statusFilter)
  const typeFilter = useUiStore((state) => state.typeFilter)
  const setQuery = useUiStore((state) => state.setQuery)
  const setStatusFilter = useUiStore((state) => state.setStatusFilter)
  const setTypeFilter = useUiStore((state) => state.setTypeFilter)
  const resetFilters = useUiStore((state) => state.resetFilters)
  const openCreateMonitor = useUiStore((state) => state.openCreateMonitor)

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return monitors.filter((monitor) => {
      if (statusFilter !== 'ALL' && monitor.status !== statusFilter) return false
      if (typeFilter !== 'ALL' && monitor.type !== typeFilter) return false
      if (needle && !`${monitor.name} ${monitor.url}`.toLowerCase().includes(needle)) return false
      return true
    })
  }, [monitors, query, statusFilter, typeFilter])

  const filtersActive = query.trim() !== '' || statusFilter !== 'ALL' || typeFilter !== 'ALL'

  return (
    <section aria-labelledby="monitors-heading" className="panel-card">
      <div className="flex flex-col gap-3 border-b border-border p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="monitors-heading" className="font-display text-[24px] leading-[28px] font-medium tracking-[-0.01em]">
              {title}
            </h2>
            <p className="mt-2 text-sm leading-6 text-ink-muted">{description}</p>
          </div>
          <span className="font-mono text-[12px] leading-4 tracking-[0.3px] text-ink-subtle uppercase tabular-nums">
            {filtered.length} of {monitors.length}
          </span>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative w-full sm:max-w-[260px]">
            <SearchIcon
              className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-ink-subtle"
              aria-hidden="true"
            />
            <label htmlFor="monitor-filter-search" className="sr-only">
              Filter monitors by name or URL
            </label>
            <input
              id="monitor-filter-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Filter by name or URL…"
              className="h-9 w-full rounded-[8px] border border-border bg-surface pr-9 pl-9 text-sm outline-none transition-colors placeholder:text-ink-subtle focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute top-1/2 right-2 grid size-6 -translate-y-1/2 place-items-center rounded-[4px] text-ink-subtle hover:bg-background hover:text-foreground"
              >
                <XIcon className="size-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Select
              items={STATUS_OPTIONS}
              value={statusFilter}
              onValueChange={(value) => setStatusFilter(value as StatusFilter)}
            >
              <SelectTrigger aria-label="Filter by status" className="h-9 w-[164px] rounded-[8px] bg-surface">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STATUS_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              items={TYPE_OPTIONS}
              value={typeFilter}
              onValueChange={(value) => setTypeFilter(value as TypeFilter)}
            >
              <SelectTrigger aria-label="Filter by probe type" className="h-9 w-[124px] rounded-[8px] bg-surface">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TYPE_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {filtersActive && (
              <Button variant="ghost" size="sm" onClick={resetFilters} className="text-ink-muted">
                <XIcon />
                Clear
              </Button>
            )}
          </div>
        </div>
      </div>

      {monitors.length === 0 ? (
        <div className="flex flex-col items-center px-6 py-16 text-center">
          <span className="grid size-11 place-items-center rounded-[8px] border border-border bg-surface text-ink-subtle">
            <RadarIcon className="size-5" aria-hidden="true" />
          </span>
          <h3 className="mt-4 text-base font-medium">No monitors yet</h3>
          <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted-foreground">
            Add your first endpoint and PulseWave will start collecting uptime and latency within seconds.
          </p>
          <Button size="sm" className="mt-5" onClick={openCreateMonitor}>
            <PlusIcon />
            Create monitor
          </Button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center px-6 py-14 text-center">
          <span className="grid size-11 place-items-center rounded-[8px] border border-border bg-surface text-ink-subtle">
            <SearchIcon className="size-5" aria-hidden="true" />
          </span>
          <h3 className="mt-4 text-base font-medium">No monitors match these filters</h3>
          <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted-foreground">
            Try a different name, status or probe type — or clear the filters to see the whole fleet.
          </p>
          <Button variant="outline" size="sm" className="mt-5" onClick={resetFilters}>
            Clear filters
          </Button>
        </div>
      ) : (
        <>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[640px] border-collapse text-sm">
              <caption className="sr-only">Monitors with status, probe type, interval and latest response</caption>
              <thead>
                <tr className="border-b border-border bg-surface">
                  <th scope="col" className={TH_CLASS}>
                    Monitor
                  </th>
                  <th scope="col" className={TH_CLASS}>
                    Status
                  </th>
                  <th scope="col" className={TH_CLASS}>
                    Type
                  </th>
                  <th scope="col" className={TH_CLASS}>
                    Interval
                  </th>
                  <th scope="col" className={cn(TH_CLASS, 'text-right')}>
                    Latest
                  </th>
                  <th scope="col" className={cn(TH_CLASS, 'text-right')}>
                    Code
                  </th>
                  <th scope="col" className={cn(TH_CLASS, 'hidden text-right xl:table-cell')}>
                    Uptime
                  </th>
                  <th scope="col" className="px-4 py-2.5">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((monitor) => (
                  <tr key={monitor.id} className="border-b border-border/70 transition-colors last:border-0 hover:bg-surface">
                    <th scope="row" className="max-w-[320px] px-4 py-3.5 text-left font-normal">
                      <Link
                        href={`/console/monitors/${monitor.id}`}
                        className="block truncate text-sm font-medium text-foreground transition-colors hover:text-primary"
                      >
                        {monitor.name}
                      </Link>
                      <p className="mt-0.5 truncate font-mono text-[11px] text-muted-foreground" title={monitor.url}>
                        {truncateUrl(monitor.url, 42)}
                      </p>
                    </th>
                    <td className="px-4 py-3">
                      <StatusPill status={monitor.status} />
                    </td>
                    <td className="px-4 py-3">
                      <TypeBadge type={monitor.type} />
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                      {formatInterval(monitor.intervalSec)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <LatencyValue monitor={monitor} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <CodeBadge code={monitor.statusCode} />
                    </td>
                    <td className="hidden px-4 py-3 text-right xl:table-cell">
                      <UptimeValue monitor={monitor} />
                    </td>
                    <td className="px-2 py-3 text-right">
                      <MonitorRowActions monitor={monitor} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="divide-y divide-border md:hidden">
            {filtered.map((monitor) => (
              <li key={monitor.id} className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <StatusPill status={monitor.status} compact />
                      <Link
                        href={`/console/monitors/${monitor.id}`}
                        className="truncate text-sm font-medium text-foreground hover:text-primary"
                      >
                        {monitor.name}
                      </Link>
                    </div>
                    <p className="mt-1 truncate font-mono text-[11px] text-muted-foreground">{truncateUrl(monitor.url, 36)}</p>
                  </div>
                  <MonitorRowActions monitor={monitor} />
                </div>
                <dl className="mt-3 grid grid-cols-3 gap-3">
                  <div>
                    <dt className="font-mono text-[10px] tracking-wide text-muted-foreground uppercase">Type</dt>
                    <dd className="mt-1">
                      <TypeBadge type={monitor.type} />
                    </dd>
                  </div>
                  <div>
                    <dt className="font-mono text-[10px] tracking-wide text-muted-foreground uppercase">Every</dt>
                    <dd className="mt-1 font-mono text-xs text-foreground">{formatInterval(monitor.intervalSec)}</dd>
                  </div>
                  <div>
                    <dt className="font-mono text-[10px] tracking-wide text-muted-foreground uppercase">Latest</dt>
                    <dd className="mt-1 flex items-center gap-1.5">
                      <LatencyValue monitor={monitor} />
                      <CodeBadge code={monitor.statusCode} />
                    </dd>
                  </div>
                </dl>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}
