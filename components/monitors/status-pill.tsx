import type { IncidentStatus, MonitorStatus } from '@/lib/mock-data'
import { cn } from '@/lib/utils'

export const STATUS_DOT: Record<MonitorStatus, string> = {
  UP: 'bg-success',
  SUSPECTED_DOWN: 'bg-warning',
  CONFIRMED_DOWN: 'bg-danger',
  PAUSED: 'bg-ink-subtle',
}

const STATUS_STYLE: Record<MonitorStatus, { label: string; short: string; text: string; pulse: boolean }> = {
  UP: { label: 'Operational', short: 'UP', text: 'text-foreground', pulse: true },
  SUSPECTED_DOWN: { label: 'Suspected down', short: 'SUSPECTED', text: 'text-warning', pulse: true },
  CONFIRMED_DOWN: { label: 'Confirmed down', short: 'DOWN', text: 'text-danger', pulse: true },
  PAUSED: { label: 'Paused', short: 'PAUSED', text: 'text-ink-muted', pulse: false },
}

export function StatusDot({ status, className }: { status: MonitorStatus; className?: string }) {
  const pulse = STATUS_STYLE[status].pulse
  return (
    <span className={cn('relative flex size-1.5 shrink-0', className)} aria-hidden="true">
      {pulse && (
        <span
          className={cn(
            'absolute inline-flex size-full animate-ping rounded-full opacity-60 motion-reduce:hidden',
            STATUS_DOT[status],
          )}
        />
      )}
      <span className={cn('relative inline-flex size-1.5 rounded-full', STATUS_DOT[status])} />
    </span>
  )
}

export function StatusPill({
  status,
  compact = false,
  className,
}: {
  status: MonitorStatus
  compact?: boolean
  className?: string
}) {
  const style = STATUS_STYLE[status]
  return (
    <span
      title={style.label}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-[4px] border border-border bg-background px-1.5 py-0.5 font-mono text-[11px] leading-4 font-medium tracking-[0.04em] whitespace-nowrap uppercase',
        style.text,
        className,
      )}
    >
      <StatusDot status={status} />
      <span className="sr-only">{style.label}</span>
      <span aria-hidden="true">{compact ? style.short : status}</span>
    </span>
  )
}

const INCIDENT_STYLE: Record<IncidentStatus, { text: string; dot: string }> = {
  SUSPECTED_DOWN: { text: 'text-warning', dot: 'bg-warning' },
  CONFIRMED_DOWN: { text: 'text-danger', dot: 'bg-danger' },
  RESOLVED: { text: 'text-success', dot: 'bg-success' },
}

export function IncidentStatusBadge({ status, className }: { status: IncidentStatus; className?: string }) {
  const style = INCIDENT_STYLE[status]
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-[4px] border border-border bg-background px-1.5 py-0.5 font-mono text-[11px] leading-4 font-medium tracking-[0.04em] whitespace-nowrap uppercase',
        style.text,
        className,
      )}
    >
      <span className={cn('size-1.5 rounded-full', style.dot)} aria-hidden="true" />
      {status}
    </span>
  )
}
