import { InboxIcon } from 'lucide-react'
import { formatClock, formatDateTime, formatMs } from '@/lib/format'
import type { Check } from '@/lib/mock-data'
import { cn } from '@/lib/utils'

const TH_CLASS =
  'px-4 py-3 text-left font-mono text-[11px] leading-4 font-normal tracking-[0.3px] text-ink-subtle uppercase'

export function ChecksTable({ checks }: { checks: Check[] }) {
  if (checks.length === 0) {
    return (
      <div className="flex flex-col items-center px-6 py-14 text-center">
        <span className="grid size-11 place-items-center rounded-[8px] border border-border bg-surface text-ink-subtle">
          <InboxIcon className="size-5" aria-hidden="true" />
        </span>
        <h3 className="mt-4 text-base font-medium">No checks recorded yet</h3>
        <p className="mt-1 max-w-sm text-sm leading-6 text-ink-muted">
          Run a check now, or wait for the next scheduled probe to land here.
        </p>
      </div>
    )
  }

  return (
    <div className="max-h-[460px] overflow-auto">
      <table className="w-full min-w-[720px] border-collapse text-sm">
        <caption className="sr-only">Most recent checks for this monitor</caption>
        <thead className="sticky top-0 z-10 bg-background/95 backdrop-blur">
          <tr className="border-b border-border">
            <th scope="col" className={TH_CLASS}>
              Checked at (UTC)
            </th>
            <th scope="col" className={TH_CLASS}>
              Result
            </th>
            <th scope="col" className={cn(TH_CLASS, 'text-right')}>
              Status
            </th>
            <th scope="col" className={cn(TH_CLASS, 'text-right')}>
              Response
            </th>
            <th scope="col" className={TH_CLASS}>
              Error
            </th>
          </tr>
        </thead>
        <tbody>
          {checks.map((check) => (
            <tr key={check.id} className="border-b border-border transition-colors last:border-0 hover:bg-surface">
              <td
                className="px-4 py-3 font-mono text-[12px] whitespace-nowrap text-ink-subtle"
                title={formatDateTime(check.checkedAt)}
              >
                {formatClock(check.checkedAt)}
              </td>
              <td className="px-4 py-3">
                <span
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-[4px] border border-border bg-background px-1.5 py-0.5 font-mono text-[11px] leading-4 font-medium tracking-[0.04em] uppercase',
                    check.isUp ? 'text-foreground' : 'text-danger',
                  )}
                >
                  <span
                    className={cn('size-1.5 rounded-full', check.isUp ? 'bg-success' : 'bg-danger')}
                    aria-hidden="true"
                  />
                  {check.isUp ? 'UP' : 'FAILED'}
                </span>
              </td>
              <td className="px-4 py-3 text-right">
                <span className="font-mono text-[12px] text-ink-soft tabular-nums">
                  {check.statusCode === null ? '—' : check.statusCode}
                </span>
              </td>
              <td className="px-4 py-3 text-right">
                <span className={cn('font-mono text-[12px] tabular-nums', check.isUp ? 'text-ink-soft' : 'text-danger')}>
                  {formatMs(check.responseTimeMs)}
                </span>
              </td>
              <td className="max-w-[260px] px-4 py-3">
                {check.errorMessage ? (
                  <span className="block truncate font-mono text-[11px] text-danger" title={check.errorMessage}>
                    {check.errorMessage}
                  </span>
                ) : (
                  <span className="text-ink-subtle">—</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
