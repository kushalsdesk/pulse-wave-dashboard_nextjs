import type { Metadata } from 'next'
import { MonitorsExplorer } from '@/components/monitors/monitors-explorer'
import { listMonitors } from '@/lib/store'

export const metadata: Metadata = {
  title: 'Monitors',
  description: 'Every PulseWave uptime, API and ping monitor with its current status.',
}

export default async function MonitorsPage() {
  const monitors = listMonitors()

  return (
    <div className="flex flex-col gap-6">
      <MonitorsExplorer
        monitors={monitors}
        title="All monitors"
        description="Every endpoint PulseWave is watching. Open a monitor for latency trends, check history and alert routing."
      />
    </div>
  )
}
