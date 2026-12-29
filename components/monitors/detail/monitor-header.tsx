import { ArrowUpRightIcon } from 'lucide-react'
import { MonitorHeaderActions } from '@/components/monitors/detail/monitor-header-actions'
import { StatusPill } from '@/components/monitors/status-pill'
import { TypeBadge } from '@/components/monitors/type-badge'
import { formatClock, formatInterval, formatMs, formatRelative, formatUptime } from '@/lib/format'
import type { Monitor } from '@/lib/mock-data'

function Meta({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="min-w-0">
      <dt className="eyebrow text-ink-subtle">{label}</dt>
      <dd className="mt-2 font-mono text-[13px] text-ink-soft tabular-nums">{value}</dd>
      {sub && <p className="mt-1 font-mono text-[11px] text-ink-subtle">{sub}</p>}
    </div>
  )
}

export function MonitorHeader({ monitor, nowIso }: { monitor: Monitor; nowIso: string }) {
  const paused = monitor.status === 'PAUSED'

  return (
    <section aria-labelledby="monitor-detail-title" className="panel-card p-5">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill status={monitor.status} />
            <TypeBadge type={monitor.type} />
            {monitor.failureCount > 0 && (
              <span className="rounded-[4px] border border-border bg-background px-1.5 py-0.5 font-mono text-[11px] leading-4 font-medium tracking-[0.04em] text-danger uppercase">
                {monitor.failureCount} consecutive {monitor.failureCount === 1 ? 'failure' : 'failures'}
              </span>
            )}
          </div>
          <h2 id="monitor-detail-title" className="mt-3 font-display text-[26px] leading-[1.08] font-medium tracking-[-0.025em] text-balance sm:text-[30px]">
            {monitor.name}
          </h2>
          <a
            href={monitor.url}
            target="_blank"
            rel="noreferrer noopener"
            className="mt-2 inline-flex max-w-full items-center gap-1.5 font-mono text-xs break-all text-ink-muted underline-offset-4 transition-colors hover:text-primary hover:underline"
          >
            {monitor.url}
            <ArrowUpRightIcon className="size-3.5 shrink-0" aria-hidden="true" />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        </div>
        <MonitorHeaderActions monitor={monitor} />
      </div>

      <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-border pt-4 sm:grid-cols-4">
        <Meta label="Interval" value={`every ${formatInterval(monitor.intervalSec)}`} />
        <Meta label="Uptime" value={formatUptime(monitor.uptimePct)} />
        <Meta label="Latest response" value={paused ? 'Paused' : formatMs(monitor.responseTimeMs)} />
        <Meta
          label="Last checked"
          value={paused || !monitor.lastCheckedAt ? 'Paused' : `${formatClock(monitor.lastCheckedAt)} UTC`}
          sub={
            paused || !monitor.lastCheckedAt
              ? 'No probes scheduled'
              : formatRelative(monitor.lastCheckedAt, nowIso)
          }
        />
      </dl>
    </section>
  )
}
