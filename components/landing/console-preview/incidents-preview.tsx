'use client'

import { useEffect, useMemo, useState } from 'react'
import { CheckIcon, CopyIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { PreviewShell, type PreviewBullet } from './preview-shell'

type IncFilter = 'all' | 'confirmed' | 'suspected' | 'resolved'

interface PreviewIncident {
  id: string
  status: 'suspected' | 'confirmed' | 'resolved'
  statusLabel: 'SUSPECTED_DOWN' | 'CONFIRMED_DOWN' | 'RESOLVED'
  service: string
  failures: number
  ongoing: boolean
  initialElapsedSec: number
  durationStatic: string
  cause: string
  started: string
  resolved: string
  steps: { text: string; tone: 'gold' | 'rose' | 'em' | 'muted' }[]
}

const SEED_INCIDENTS: PreviewIncident[] = [
  {
    id: 'inc-1',
    status: 'suspected',
    statusLabel: 'SUSPECTED_DOWN',
    service: 'Auth Service',
    failures: 3,
    ongoing: true,
    initialElapsedSec: 3 * 60 + 32,
    durationStatic: '',
    cause: 'p95 latency crossed the 1.5s threshold after a cache flush',
    started: 'Dec 27, 05:24 UTC',
    resolved: 'Ongoing',
    steps: [
      { text: '05:22 UTC 1/3 SUSPECTED', tone: 'gold' },
      { text: '05:24 UTC 3/3 threshold pending', tone: 'gold' },
      { text: 'Holding pages', tone: 'muted' },
    ],
  },
  {
    id: 'inc-2',
    status: 'confirmed',
    statusLabel: 'CONFIRMED_DOWN',
    service: 'Checkout Flow',
    failures: 14,
    ongoing: true,
    initialElapsedSec: 13 * 60 + 32,
    durationStatic: '',
    cause: 'Upstream payment gateway returned 504 after the 5s timeout',
    started: 'Dec 27, 05:14 UTC',
    resolved: 'Ongoing',
    steps: [
      { text: '05:11 UTC 1/3 SUSPECTED', tone: 'gold' },
      { text: '05:14 UTC 3/3 CONFIRMED_DOWN', tone: 'rose' },
      { text: 'Webhook dispatched (84ms)', tone: 'muted' },
    ],
  },
  {
    id: 'inc-3',
    status: 'resolved',
    statusLabel: 'RESOLVED',
    service: 'GraphQL Gateway',
    failures: 28,
    ongoing: false,
    initialElapsedSec: 0,
    durationStatic: '14m',
    cause: 'Bad schema release returned 502 from the gateway tier',
    started: 'Dec 27, 04:12 UTC',
    resolved: 'Dec 27, 04:26 UTC',
    steps: [
      { text: '04:12 UTC CONFIRMED_DOWN', tone: 'rose' },
      { text: 'Rollback deployed', tone: 'muted' },
      { text: '04:26 UTC RESOLVED (3 healthy checks)', tone: 'em' },
    ],
  },
  {
    id: 'inc-4',
    status: 'resolved',
    statusLabel: 'RESOLVED',
    service: 'Checkout Flow',
    failures: 29,
    ongoing: false,
    initialElapsedSec: 0,
    durationStatic: '29m',
    cause: 'TLS certificate renewal missed for shop.pulsewave.dev',
    started: 'Dec 26, 22:17 UTC',
    resolved: 'Dec 26, 22:46 UTC',
    steps: [
      { text: '22:17 UTC CONFIRMED_DOWN', tone: 'rose' },
      { text: 'Cert rotated', tone: 'muted' },
      { text: '22:46 UTC RESOLVED (3 healthy checks)', tone: 'em' },
    ],
  },
  {
    id: 'inc-5',
    status: 'resolved',
    statusLabel: 'RESOLVED',
    service: 'Auth Service',
    failures: 48,
    ongoing: false,
    initialElapsedSec: 0,
    durationStatic: '12m',
    cause: 'Session store failover — connection pool exhausted',
    started: 'Dec 26, 18:04 UTC',
    resolved: 'Dec 26, 18:16 UTC',
    steps: [
      { text: '18:04 UTC CONFIRMED_DOWN', tone: 'rose' },
      { text: 'Pool drained', tone: 'muted' },
      { text: '18:16 UTC RESOLVED (3 healthy checks)', tone: 'em' },
    ],
  },
  {
    id: 'inc-6',
    status: 'resolved',
    statusLabel: 'RESOLVED',
    service: 'Billing Webhooks',
    failures: 9,
    ongoing: false,
    initialElapsedSec: 0,
    durationStatic: '6m',
    cause: 'Payment relay timed out during retry burst',
    started: 'Dec 26, 14:30 UTC',
    resolved: 'Dec 26, 14:36 UTC',
    steps: [
      { text: '14:30 UTC CONFIRMED_DOWN', tone: 'rose' },
      { text: 'Queue cleared', tone: 'muted' },
      { text: '14:36 UTC RESOLVED (3 healthy checks)', tone: 'em' },
    ],
  },
  {
    id: 'inc-7',
    status: 'resolved',
    statusLabel: 'RESOLVED',
    service: 'Edge Worker',
    failures: 17,
    ongoing: false,
    initialElapsedSec: 0,
    durationStatic: '11m',
    cause: 'Upstream resolver returned SERVFAIL in ap-south',
    started: 'Dec 26, 09:41 UTC',
    resolved: 'Dec 26, 09:52 UTC',
    steps: [
      { text: '09:41 UTC CONFIRMED_DOWN', tone: 'rose' },
      { text: 'Failover route', tone: 'muted' },
      { text: '09:52 UTC RESOLVED (3 healthy checks)', tone: 'em' },
    ],
  },
  {
    id: 'inc-8',
    status: 'resolved',
    statusLabel: 'RESOLVED',
    service: 'PulseWave API',
    failures: 6,
    ongoing: false,
    initialElapsedSec: 0,
    durationStatic: '4m',
    cause: 'Rate-limiter Redis shard stepped down during failover',
    started: 'Dec 25, 21:10 UTC',
    resolved: 'Dec 25, 21:14 UTC',
    steps: [
      { text: '21:10 UTC CONFIRMED_DOWN', tone: 'rose' },
      { text: 'Primary elected', tone: 'muted' },
      { text: '21:14 UTC RESOLVED (3 healthy checks)', tone: 'em' },
    ],
  },
]

const BULLETS: PreviewBullet[] = [
  { key: 'tabs', label: 'Filter tabs for All, Confirmed, Suspected and Resolved with counts' },
  { key: 'entries', label: 'Root cause, failure count and duration on every entry' },
  { key: 'stamps', label: 'UTC start and resolve stamps ready to paste into a post-mortem' },
]

function formatElapsed(sec: number) {
  const m = Math.floor(sec / 60)
  const s = sec % 60
  return `${m}m ${String(s).padStart(2, '0')}s`
}

export function IncidentsPreview() {
  const [filter, setFilter] = useState<IncFilter>('all')
  const [search, setSearch] = useState('')
  const [expandedId, setExpandedId] = useState<string | null>('inc-2')
  const [tick, setTick] = useState(0)
  const [copiedId, setCopiedId] = useState<string | null>(null)

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (mq.matches) return
    const id = setInterval(() => setTick((t) => t + 1), 1000)
    return () => clearInterval(id)
  }, [])

  const counts = useMemo(
    () => ({
      all: SEED_INCIDENTS.length,
      confirmed: SEED_INCIDENTS.filter((i) => i.status === 'confirmed').length,
      suspected: SEED_INCIDENTS.filter((i) => i.status === 'suspected').length,
      resolved: SEED_INCIDENTS.filter((i) => i.status === 'resolved').length,
    }),
    [],
  )

  const filtered = useMemo(
    () =>
      SEED_INCIDENTS.filter((inc) => {
        const matchesF = filter === 'all' || inc.status === filter
        const q = search.trim().toLowerCase()
        const matchesQ =
          !q ||
          inc.service.toLowerCase().includes(q) ||
          inc.cause.toLowerCase().includes(q) ||
          inc.statusLabel.toLowerCase().includes(q)
        return matchesF && matchesQ
      }),
    [filter, search],
  )

  const copyStamp = async (inc: PreviewIncident, showToast: (msg: string) => void) => {
    const text = `[${inc.statusLabel}] ${inc.service} — ${inc.cause}\nStarted: ${inc.started} | Resolved: ${inc.resolved} | Failures: ${inc.failures}`
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      const ta = document.createElement('textarea')
      ta.value = text
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.select()
      try {
        document.execCommand('copy')
      } catch {
        // ignore fallback copy errors
      }
      document.body.removeChild(ta)
    }
    setCopiedId(inc.id)
    showToast('Copied for post-mortem ✓')
    setTimeout(() => setCopiedId((cur) => (cur === inc.id ? null : cur)), 1800)
  }

  return (
    <PreviewShell
      index="03"
      title="Incidents"
      description="A fleet-wide timeline ordered newest first, with status tabs that carry live counts and rows that stay dense enough to scan."
      url="pulsewave.dev/console/incidents"
      caption="Capture 03 · Incidents · 1440px viewport"
      activeNav="Incidents"
      openIncidentsCount={counts.confirmed + counts.suspected}
      crumb="PULSEWAVE / INCIDENTS"
      pageTitle="Incidents"
      bullets={BULLETS}
      searchPlaceholder="Search incidents..."
      searchValue={search}
      onSearchChange={setSearch}
    >
      {({ spotlight, showToast }) => (
        <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-[8px] border border-[#1c1c22] bg-[#0c0c10]">
          {/* Header & Tabs */}
          <div className="flex shrink-0 flex-wrap items-end justify-between gap-3 border-b border-[#1c1c22] px-4 py-4">
            <div>
              <div className="font-mono text-[11px] font-semibold tracking-[0.06em] text-[#fbbf24]">
                TIMELINE
              </div>
              <h4 className="mt-0.5 text-[15.5px] font-semibold text-white">Incident timeline</h4>
              <p className="mt-0.5 text-[12px] text-[#9ca3af]">
                Every state change across the fleet, newest first, with root cause and recovery time.
              </p>
            </div>

            <div
              role="tablist"
              aria-label="Filter incidents by status"
              className={cn(
                'pw-cp-zone inline-flex rounded-[7px] border border-[#272730] bg-[#111116] p-0.5',
                spotlight === 'tabs' && 'is-spotlit',
              )}
            >
              {(
                [
                  { id: 'all', label: 'All', count: counts.all },
                  { id: 'confirmed', label: 'Confirmed', count: counts.confirmed },
                  { id: 'suspected', label: 'Suspected', count: counts.suspected },
                  { id: 'resolved', label: 'Resolved', count: counts.resolved },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={filter === tab.id}
                  onClick={() => setFilter(tab.id)}
                  className={cn(
                    'inline-flex cursor-pointer items-center gap-1.5 rounded-[5px] px-2.5 py-1 text-[11.5px] font-semibold transition-colors',
                    filter === tab.id
                      ? 'bg-[#f5b82e]/[0.18] text-[#ffe082]'
                      : 'text-[#9ca3af] hover:text-white',
                  )}
                >
                  <span>{tab.label}</span>
                  <span className="tabular font-mono text-[11px] opacity-85">{tab.count}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Incident Rows */}
          <div className="pw-cp-scroll min-h-0 flex-1 divide-y divide-[#1c1c22] overflow-y-auto">
            {filtered.map((inc) => {
              const isExpanded = expandedId === inc.id
              const badgeClass =
                inc.status === 'confirmed'
                  ? 'border-[#fb7185]/30 bg-[#f43f5e]/10 text-[#fb7185]'
                  : inc.status === 'suspected'
                    ? 'border-[#f59e0b]/35 bg-[#f59e0b]/10 text-[#fcd34d]'
                    : 'border-[#10b981]/30 bg-[#10b981]/10 text-[#34d399]'
              return (
                <div
                  key={inc.id}
                  onClick={() => setExpandedId(isExpanded ? null : inc.id)}
                  className={cn(
                    'group cursor-pointer px-4 py-3.5 transition-colors hover:bg-[#14141b]',
                    spotlight === 'entries' && 'bg-[#f5b82e]/[0.025]',
                  )}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={cn(
                          'inline-flex items-center gap-1.5 rounded-[4px] border px-2 py-0.5 font-mono text-[10.5px] font-semibold tracking-[0.02em]',
                          badgeClass,
                        )}
                      >
                        {inc.ongoing && (
                          <span
                            className={cn(
                              'pw-cp-dot',
                              inc.status === 'confirmed' ? 'crimson' : 'gold',
                            )}
                            aria-hidden="true"
                          />
                        )}
                        {inc.statusLabel}
                      </span>
                      <span className="text-[13px] font-semibold text-[#f4f4f5]">{inc.service}</span>
                      <span className="rounded-[4px] border border-white/[0.1] bg-white/[0.035] px-1.5 py-px font-mono text-[11px] font-medium text-[#b4b4bd]">
                        {inc.failures} failures
                      </span>
                    </div>
                    <span className="tabular font-mono text-[11.5px] font-semibold text-[#d4d4d8]">
                      {inc.ongoing ? formatElapsed(inc.initialElapsedSec + tick) : inc.durationStatic}
                    </span>
                  </div>

                  <p className="mt-1.5 text-[12.5px] leading-[1.5] text-[#e4e4e7]">{inc.cause}</p>

                  {/* UTC Stamps Row */}
                  <div
                    className={cn(
                      'mt-2 -mx-1.5 flex flex-wrap items-center justify-between gap-2 rounded-[5px] border border-transparent px-1.5 py-1 font-mono text-[11px] text-[#8b8b95] transition-colors',
                      spotlight === 'stamps' && 'pw-cp-stamps-spotlit',
                    )}
                  >
                    <div className="flex flex-wrap items-center gap-4">
                      <span>
                        STARTED <strong className="font-semibold text-[#d4d4d8]">{inc.started}</strong>
                      </span>
                      <span>
                        RESOLVED <strong className="font-semibold text-[#d4d4d8]">{inc.resolved}</strong>
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        void copyStamp(inc, showToast)
                      }}
                      className={cn(
                        'inline-flex cursor-pointer items-center gap-1 rounded-[4px] border border-white/[0.16] bg-white/[0.04] px-2 py-0.5 font-mono text-[11px] font-medium text-[#d4d4d8] transition-all hover:border-[#f5b82e]/60 hover:bg-[#f5b82e]/12 hover:text-[#ffe082]',
                        spotlight === 'stamps' || copiedId === inc.id
                          ? 'opacity-100'
                          : 'opacity-0 group-hover:opacity-100',
                      )}
                    >
                      {copiedId === inc.id ? (
                        <>
                          <CheckIcon className="size-3 text-[#34d399]" aria-hidden="true" />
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

                  {/* Click-to-Inspect Forensic Drawer (typed JSX, zero raw HTML) */}
                  {isExpanded && (
                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5 rounded-[6px] border border-[#f5b82e]/30 bg-[#08080b] px-3 py-2 font-mono text-[11px] font-medium">
                      {inc.steps.map((s, i) => (
                        <span key={s.text} className="inline-flex items-center gap-1.5">
                          {i > 0 && <span className="text-[#71717a]">→</span>}
                          <span
                            className={cn(
                              s.tone === 'gold' && 'text-[#fcd34d]',
                              s.tone === 'rose' && 'text-[#fca5a5]',
                              s.tone === 'em' && 'text-[#6ee7b7]',
                              s.tone === 'muted' && 'text-[#b4b4bd]',
                            )}
                          >
                            {s.text}
                          </span>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )
            })}

            {filtered.length === 0 && (
              <div className="px-4 py-10 text-center font-mono text-[11.5px] text-[#71717a]">
                No incidents match this filter.
              </div>
            )}
          </div>
        </div>
      )}
    </PreviewShell>
  )
}
