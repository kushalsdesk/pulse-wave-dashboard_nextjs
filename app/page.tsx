import type { Metadata } from 'next'
import { LandingPage } from '@/components/landing/landing-page'
import { getOverview } from '@/lib/store'

export const metadata: Metadata = {
  title: { absolute: 'PulseWave — The observability console for platform teams' },
  description:
    'PulseWave is a self-hosted observability console: probe every HTTP, API and PING endpoint, confirm real outages before paging, and route incidents on your own infrastructure.',
  openGraph: {
    title: 'PulseWave — The Observability Console for Platform Teams',
    description:
      'Self-hosted uptime, latency and incident monitoring. Probe every endpoint, confirm real outages, route the incident.',
    type: 'website',
    siteName: 'PulseWave',
    images: [{ url: '/og.png', width: 1200, height: 630, alt: 'PulseWave — The Observability Console for Platform Teams' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'PulseWave — The Observability Console for Platform Teams',
    description:
      'Self-hosted uptime, latency and incident monitoring. Probe every endpoint, confirm real outages, route the incident.',
    images: ['/og.png'],
  },
}

export default function HomePage() {
  const { kpis, counts } = getOverview()

  return (
    <LandingPage
      facts={{ monitors: kpis.total, checks: counts.checks, openIncidents: kpis.activeOutages }}
    />
  )
}
