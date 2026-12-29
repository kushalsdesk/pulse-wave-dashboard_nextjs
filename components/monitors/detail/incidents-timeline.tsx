import { ShieldCheckIcon } from 'lucide-react'
import { IncidentStatusBadge } from '@/components/monitors/status-pill'
import { formatDateTime, formatDuration } from '@/lib/format'
import type { Incident } from '@/lib/mock-data'
import { cn } from '@/lib/utils'

const DOT_TONE: Record<Incident['status'], string> = {
  SUSPECTED_DOWN: 'bg-warning ring-warning/15',
  CONFIRMED_DOWN: 'bg-danger ring-danger/15',
  RESOLVED: 'bg-success ring-success/15',
}

export function IncidentsTimeline({ incidents, nowIso }: { incidents: Incident[]; nowIso: string }) {
  if (incidents.length === 0) {
    return (
      <div className="flex flex-col items-center px-6 py-14 text-center">
        <span className="grid size-11 place-items-center rounded-[8px] border border-success/25 bg-success/10 text-success">
          <ShieldCheckIcon className="size-5" aria-hidden="true" />
        </span>
        <h3 className="mt-4 text-base font-medium">No incidents recorded</h3>
        <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted-foreground">
          Every probe for this monitor has been healthy. If it goes down, the timeline will start here.
        </p>
      </div>
    )
  }

  return (
    <ol className="flex flex-col px-5 py-5">
      {incidents.map((incident, index) => {
        const ongoing = incident.status !== 'RESOLVED' || incident.resolvedAt === null
        const duration = ongoing
          ? new Date(nowIso).getTime() - new Date(incident.startedAt).getTime()
          : (incident.durationMs ?? 0)
        return (
          <li key={incident.id} className="relative flex gap-4 pb-5 last:pb-0">
            <div className="flex flex-col items-center" aria-hidden="true">
              <span className={cn('mt-1.5 size-2 rounded-full', DOT_TONE[incident.status].split(' ')[0])} />
              {index < incidents.length - 1 && <span className="mt-1.5 w-px flex-1 bg-border" />}
            </div>

            <article className="min-w-0 flex-1 rounded-[8px] border border-border bg-surface p-4">
              <div className="flex flex-wrap items-center gap-2">
                <IncidentStatusBadge status={incident.status} />
                <span className="rounded-[4px] border border-border bg-background px-1.5 py-0.5 font-mono text-[11px] leading-4 text-ink-muted">
                  {incident.failureCount} {incident.failureCount === 1 ? 'failure' : 'failures'}
                </span>
                <span className="ml-auto font-mono text-[11px] tabular-nums text-muted-foreground">
                  {ongoing ? `${formatDuration(duration)} so far` : formatDuration(duration)}
                </span>
              </div>

              <p className="mt-3 text-[15px] leading-6 text-ink-soft">{incident.rootCause}</p>

              <dl className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-border/70 pt-3 font-mono text-[11px] text-muted-foreground">
                <div className="flex items-center gap-1.5">
                  <dt>Started</dt>
                  <dd className="text-foreground/80">{formatDateTime(incident.startedAt)} UTC</dd>
                </div>
                <div className="flex items-center gap-1.5">
                  <dt>Resolved</dt>
                  <dd className="text-foreground/80">
                    {incident.resolvedAt ? `${formatDateTime(incident.resolvedAt)} UTC` : 'Ongoing'}
                  </dd>
                </div>
              </dl>
            </article>
          </li>
        )
      })}
    </ol>
  )
}
