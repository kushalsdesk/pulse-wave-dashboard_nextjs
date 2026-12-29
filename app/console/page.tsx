import type { Metadata } from 'next'
import { MonitorsExplorer } from '@/components/monitors/monitors-explorer'
import { FleetStrip } from '@/components/overview/fleet-strip'
import { KpiCards } from '@/components/overview/kpi-cards'
import { LatencyOverviewCard } from '@/components/overview/latency-overview-card'
import { getOverview } from '@/lib/store'

export const metadata: Metadata = {
  title: 'Overview',
  description: 'Fleet-wide uptime, latency and outage summary for every PulseWave monitor.',
}

export default async function OverviewPage() {
  const { kpis, series, monitors, counts } = getOverview()

  return (
    <div className="flex flex-col gap-6">
      <FleetStrip kpis={kpis} counts={counts} />
      <KpiCards kpis={kpis} />
      <LatencyOverviewCard series={series} />
      <MonitorsExplorer
        monitors={monitors}
        title="Monitors"
        description="Search the fleet, filter by status or probe type, and act on a monitor without leaving the page."
      />
    </div>
  )
}
