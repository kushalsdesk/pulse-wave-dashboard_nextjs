'use client'

import Link from 'next/link'
import { ShieldCheckIcon } from 'lucide-react'
import { IncidentStatusBadge } from '@/components/monitors/status-pill'
import { formatDateTime, formatDuration } from '@/lib/format'
import type { Incident } from '@/lib/mock-data'
import { useUiStore, type IncidentFilter } from '@/lib/stores/ui-store'
import { cn } from '@/lib/utils'

const FILTERS: { value: IncidentFilter; label: string }[] = [
  { value: 'ALL', label: 'All' },
  { value: 'CONFIRMED_DOWN', label: 'Confirmed' },
  { value: 'SUSPECTED_DOWN', label: 'Suspected' },
  { value: 'RESOLVED', label: 'Resolved' },
]

export function IncidentsList({ incidents, nowIso }: { incidents: Incident[]; nowIso: string }) {
  const incidentFilter = useUiStore((state) => state.incidentFilter)
  const setIncidentFilter = useUiStore((state) => state.setIncidentFilter)

  const counts = incidents.reduce<Record<IncidentFilter, number>>(
    (accumulator, incident) => {
      accumulator.ALL += 1
      accumulator[incident.status] += 1
      return accumulator
    },
    { ALL: 0, SUSPECTED_DOWN: 0, CONFIRMED_DOWN: 0, RESOLVED: 0 },
  )

  const filtered = incidentFilter === 'ALL' ? incidents : incidents.filter((incident) => incident.status === incidentFilter)

  return (
    <section aria-labelledby="incident-timeline-heading" className="panel-card">
      <div className="flex flex-col gap-5 border-b border-border px-5 py-6 sm:flex-row sm:items-end sm:justify-between sm:px-6">
        <div>
          <p className="eyebrow text-ink-subtle">Timeline</p>
          <h2
            id="incident-timeline-heading"
            className="mt-2 font-display text-[24px] leading-[28px] font-medium tracking-[-0.01em]"
          >
            Incident timeline
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-6 text-ink-muted">
            Every state change across the fleet, newest first, with root cause and recovery time.
          </p>
        </div>

        <div role="group" aria-label="Filter incidents by status" className="flex flex-wrap items-center gap-5">
          {FILTERS.map((filter) => {
            const active = incidentFilter === filter.value
            return (
              <button
                key={filter.value}
                type="button"
                aria-pressed={active}
                onClick={() => setIncidentFilter(filter.value)}
                className={cn(
                  'relative h-8 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
                  active ? 'text-foreground' : 'text-ink-subtle hover:text-ink-soft',
                )}
              >
                <span className="inline-flex items-center gap-1.5">
                  {filter.label}
                  <span className="font-mono text-[11px] leading-4 text-ink-subtle tabular-nums">
                    {counts[filter.value]}
                  </span>
                </span>
                {active && <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[2px] bg-primary" />}
              </button>
            )
          })}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center px-6 py-16 text-center">
          <span className="grid size-11 place-items-center rounded-[8px] border border-border bg-surface text-success">
            <ShieldCheckIcon className="size-5" aria-hidden="true" />
          </span>
          <h3 className="mt-4 text-base font-medium">
            {incidents.length === 0 ? 'No incidents have been recorded' : 'Nothing matches this filter'}
          </h3>
          <p className="mt-1 max-w-sm text-sm leading-6 text-ink-muted">
            {incidents.length === 0
              ? 'When a monitor fails enough consecutive probes, its incident will appear here.'
              : 'Try another status, or switch back to All to see the full timeline.'}
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-border">
          {filtered.map((incident) => {
            const ongoing = incident.status !== 'RESOLVED' || incident.resolvedAt === null
            const duration = ongoing
              ? new Date(nowIso).getTime() - new Date(incident.startedAt).getTime()
              : (incident.durationMs ?? 0)
            return (
              <li key={incident.id} className="px-5 py-5 transition-colors hover:bg-surface sm:px-6">
                <div className="flex flex-wrap items-center gap-3">
                  <IncidentStatusBadge status={incident.status} />
                  <Link
                    href={`/console/monitors/${incident.monitorId}`}
                    className="text-[15px] leading-6 font-medium text-foreground underline-offset-4 transition-colors hover:text-primary hover:underline"
                  >
                    {incident.monitorName}
                  </Link>
                  <span className="rounded-[4px] border border-border bg-background px-1.5 py-0.5 font-mono text-[11px] leading-4 text-ink-muted">
                    {incident.failureCount} {incident.failureCount === 1 ? 'failure' : 'failures'}
                  </span>
                  <span className="ml-auto font-mono text-[12px] leading-4 text-ink-subtle tabular-nums">
                    {ongoing ? `${formatDuration(duration)} so far` : formatDuration(duration)}
                  </span>
                </div>

                <p className="mt-3 text-[15px] leading-6 text-ink-soft">{incident.rootCause}</p>

                <dl className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-1 border-t border-border pt-3 font-mono text-[12px] leading-4 text-ink-subtle">
                  <div className="flex items-center gap-2">
                    <dt className="tracking-[0.3px] uppercase">Started</dt>
                    <dd className="text-ink-soft">{formatDateTime(incident.startedAt)} UTC</dd>
                  </div>
                  <div className="flex items-center gap-2">
                    <dt className="tracking-[0.3px] uppercase">Resolved</dt>
                    <dd className="text-ink-soft">
                      {incident.resolvedAt ? `${formatDateTime(incident.resolvedAt)} UTC` : 'Ongoing'}
                    </dd>
                  </div>
                </dl>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
