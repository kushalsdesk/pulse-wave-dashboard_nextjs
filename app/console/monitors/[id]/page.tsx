import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { MonitorLatencyChart } from '@/components/charts/monitor-latency-chart'
import { AlertChannelsPanel } from '@/components/monitors/detail/alert-channels-panel'
import { ChecksTable } from '@/components/monitors/detail/checks-table'
import { IncidentsTimeline } from '@/components/monitors/detail/incidents-timeline'
import { MonitorHeader } from '@/components/monitors/detail/monitor-header'
import { MonitorTabs } from '@/components/monitors/detail/monitor-tabs'
import { formatSpan } from '@/lib/format'
import { getMonitorDetail } from '@/lib/store'

type PageProps = { params: Promise<{ id: string }> }

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params
  const detail = getMonitorDetail(id)
  if (!detail) return { title: 'Monitor not found' }
  return {
    title: detail.monitor.name,
    description: `Uptime, latency, check history and incident timeline for ${detail.monitor.name}.`,
  }
}

export default async function MonitorDetailPage({ params }: PageProps) {
  const { id } = await params
  const detail = getMonitorDetail(id)
  if (!detail) notFound()

  const { monitor, checks, incidents, channels, series, windowMs, nowIso } = detail

  return (
    <div className="flex flex-col gap-6">
      <MonitorHeader monitor={monitor} nowIso={nowIso} />

      <section aria-labelledby="latency-heading" className="panel-card">
        <div className="flex flex-wrap items-end justify-between gap-2 border-b border-border px-5 py-4 sm:px-6">
          <div>
            <h2 id="latency-heading" className="font-display text-[24px] leading-[28px] font-medium tracking-[-0.01em]">
              Response time
            </h2>
            <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
              {series.length > 1
                ? `${series.length} probes over the last ${formatSpan(windowMs)}. Hover any point for its status code.`
                : 'Waiting for enough probes to draw a latency trend.'}
            </p>
          </div>
          <span className="font-mono text-[11px] text-ink-subtle">responseTimeMs · checkedAt</span>
        </div>
        <div className="px-2 pt-5 pb-4 sm:px-4">
          {series.length > 1 ? (
            <MonitorLatencyChart points={series} />
          ) : (
            <div className="flex h-[280px] flex-col items-center justify-center gap-2 px-6 text-center">
              <p className="text-sm font-medium">Not enough probes yet</p>
              <p className="max-w-xs text-xs leading-relaxed text-muted-foreground">
                {monitor.status === 'PAUSED'
                  ? 'This monitor is paused, so no new probes are being scheduled. Resume it to collect latency samples.'
                  : 'Run a check or wait for the next scheduled probe — the trend appears after two samples.'}
              </p>
            </div>
          )}
        </div>
      </section>

      <MonitorTabs
        checkCount={checks.length}
        checks={<ChecksTable checks={checks} />}
        incidentCount={incidents.length}
        incidents={<IncidentsTimeline incidents={incidents} nowIso={nowIso} />}
        channelCount={channels.length}
        channels={<AlertChannelsPanel monitorId={monitor.id} channels={channels} />}
      />
    </div>
  )
}
