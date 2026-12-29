'use client'

import { useState } from 'react'
import Link from 'next/link'
import { CheckIcon, CopyIcon, ShieldCheckIcon } from 'lucide-react'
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
  const [copiedId, setCopiedId] = useState<string | null>(null)

  const counts = incidents.reduce<Record<IncidentFilter, number>>(
    (accumulator, incident) => {
      accumulator.ALL += 1
      accumulator[incident.status] += 1
      return accumulator
    },
    { ALL: 0, SUSPECTED_DOWN: 0, CONFIRMED_DOWN: 0, RESOLVED: 0 },
  )

  const filtered = incidentFilter === 'ALL' ? incidents : incidents.filter((incident) => incident.status === incidentFilter)

  async function handleCopyUtc(incident: Incident) {
    const started = `${formatDateTime(incident.startedAt)} UTC`
    const resolved = incident.resolvedAt ? `${formatDateTime(incident.resolvedAt)} UTC` : 'Ongoing'
    const text = `[${incident.status}] ${incident.monitorName} — ${incident.rootCause}\nStarted: ${started} | Resolved: ${resolved} | Failures: ${incident.failureCount}`
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      // Clipboard API unavailable in restricted contexts
    }
    setCopiedId(incident.id)
    setTimeout(() => setCopiedId((cur) => (cur === incident.id ? null : cur)), 1800)
  }

  return (
    <section aria-labelledby="incident-timeline-heading" className="panel-card">
      <div className="flex flex-col gap-5 border-b border-border px-5 py-6 sm:flex-row sm:items-end sm:justify-between sm:px-6">
        <div>
          <p className="font-mono text-[11px] leading-4 font-semibold tracking-[0.06em] text-primary uppercase">
            Timeline
          </p>
          <h2
            id="incident-timeline-heading"
            className="mt-1.5 font-display text-[22px] leading-[28px] font-semibold tracking-[-0.015em]"
          >
            Incident timeline
          </h2>
          <p className="mt-1.5 max-w-xl text-sm leading-6 text-ink-muted">
            Every state change across the fleet, newest first, with root cause and recovery time.
          </p>
        </div>

        <div
          role="group"
          aria-label="Filter incidents by status"
          className="inline-flex flex-wrap rounded-[7px] border border-border bg-surface p-0.5"
        >
          {FILTERS.map((filter) => {
            const active = incidentFilter === filter.value
            return (
              <button
                key={filter.value}
                type="button"
                aria-pressed={active}
                onClick={() => setIncidentFilter(filter.value)}
                className={cn(
                  'inline-flex cursor-pointer items-center gap-1.5 rounded-[5px] px-3 py-1.5 text-[12.5px] font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
                  active
                    ? 'bg-primary/15 text-primary'
                    : 'text-ink-muted hover:text-foreground',
                )}
              >
                <span>{filter.label}</span>
                <span className="font-mono text-[11px] leading-4 opacity-80 tabular-nums">
                  {counts[filter.value]}
                </span>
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
              <li key={incident.id} className="group px-5 py-5 transition-colors hover:bg-surface/70 sm:px-6">
                <div className="flex flex-wrap items-center gap-3">
                  <IncidentStatusBadge status={incident.status} />
                  <Link
                    href={`/console/monitors/${incident.monitorId}`}
                    className="text-[15px] leading-6 font-semibold text-foreground underline-offset-4 transition-colors hover:text-primary hover:underline"
                  >
                    {incident.monitorName}
                  </Link>
                  <span className="rounded-[4px] border border-border bg-background px-2 py-0.5 font-mono text-[11px] leading-4 font-medium text-ink-muted">
                    {incident.failureCount} {incident.failureCount === 1 ? 'failure' : 'failures'}
                  </span>
                  <span className="ml-auto font-mono text-[12px] leading-4 font-semibold text-ink-soft tabular-nums">
                    {ongoing ? `${formatDuration(duration)} so far` : formatDuration(duration)}
                  </span>
                </div>

                <p className="mt-3 text-[15px] leading-6 text-ink-soft">{incident.rootCause}</p>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3 font-mono text-[11.5px] leading-4 text-ink-muted">
                  <dl className="flex flex-wrap items-center gap-x-6 gap-y-1">
                    <div className="flex items-center gap-2">
                      <dt className="tracking-[0.04em] uppercase">Started</dt>
                      <dd className="font-medium text-foreground">{formatDateTime(incident.startedAt)} UTC</dd>
                    </div>
                    <div className="flex items-center gap-2">
                      <dt className="tracking-[0.04em] uppercase">Resolved</dt>
                      <dd className="font-medium text-foreground">
                        {incident.resolvedAt ? `${formatDateTime(incident.resolvedAt)} UTC` : 'Ongoing'}
                      </dd>
                    </div>
                  </dl>

                  <button
                    type="button"
                    onClick={() => void handleCopyUtc(incident)}
                    className={cn(
                      'inline-flex cursor-pointer items-center gap-1.5 rounded-[5px] border border-border bg-background px-2.5 py-1 font-mono text-[11px] font-medium text-ink-muted transition-colors hover:border-primary/45 hover:bg-primary/10 hover:text-primary',
                      copiedId === incident.id && 'border-success/40 text-success',
                    )}
                  >
                    {copiedId === incident.id ? (
                      <>
                        <CheckIcon className="size-3" aria-hidden="true" />
                        Copied
                      </>
                    ) : (
                      <>
                        <CopyIcon className="size-3" aria-hidden="true" />
                        Copy UTC
                      </>
                    )}
                  </button>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
