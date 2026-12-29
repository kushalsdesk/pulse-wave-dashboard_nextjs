import type { Metadata } from 'next'
import { IncidentsList } from '@/components/incidents/incidents-list'
import { listIncidents } from '@/lib/store'

export const metadata: Metadata = {
  title: 'Incidents',
  description: 'Open and resolved incidents across every PulseWave monitor, with root causes and durations.',
}

export default async function IncidentsPage() {
  const incidents = listIncidents()
  const nowIso = new Date().toISOString()

  return <IncidentsList incidents={incidents} nowIso={nowIso} />
}
