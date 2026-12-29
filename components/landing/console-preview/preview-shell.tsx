'use client'

import { useCallback, useEffect, useId, useRef, useState } from 'react'
import {
  ActivityIcon,
  AlertTriangleIcon,
  LayoutGridIcon,
  LogOutIcon,
  SettingsIcon,
} from 'lucide-react'
import { cn } from '@/lib/utils'

export type PreviewNavKey = 'Overview' | 'Monitors' | 'Incidents' | 'Settings'

export interface PreviewBullet {
  key: string
  label: string
}

interface PreviewShellProps {
  index: string
  title: string
  description: string
  url: string
  caption: string
  activeNav: PreviewNavKey
  openIncidentsCount?: number
  crumb: string
  pageTitle: string
  bullets: PreviewBullet[]
  topbarExtra?: React.ReactNode
  searchPlaceholder?: string
  searchValue?: string
  onSearchChange?: (val: string) => void
  onNewMonitorClick?: () => void
  children: (ctx: {
    spotlight: string | null
    showToast: (msg: string) => void
    pauseSpotlight: () => void
  }) => React.ReactNode
}

const NAV_ITEMS: { key: PreviewNavKey; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: 'Overview', icon: LayoutGridIcon },
  { key: 'Monitors', icon: ActivityIcon },
  { key: 'Incidents', icon: AlertTriangleIcon },
  { key: 'Settings', icon: SettingsIcon },
]

const PREVIEW_ANCHORS: Partial<Record<PreviewNavKey, string>> = {
  Overview: 'preview-overview',
  Monitors: 'preview-monitors',
  Incidents: 'preview-incidents',
}

export function PreviewShell({
  index,
  title,
  description,
  url,
  caption,
  activeNav,
  openIncidentsCount = 2,
  crumb,
  pageTitle,
  bullets,
  topbarExtra,
  searchPlaceholder = 'Search monitors...',
  searchValue,
  onSearchChange,
  onNewMonitorClick,
  children,
}: PreviewShellProps) {
  const grainId = useId()
  const stageRef = useRef<HTMLDivElement>(null)
  const searchInputRef = useRef<HTMLInputElement>(null)
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const [guided, setGuided] = useState(true)
  const [spotlight, setSpotlight] = useState<string | null>(null)
  const [spotIdx, setSpotIdx] = useState(0)
  const [meshMs, setMeshMs] = useState<[number, number, number]>([41, 86, 132])
  const [toast, setToast] = useState<string | null>(null)

  const showToast = useCallback((msg: string) => {
    setToast(msg)
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    toastTimerRef.current = setTimeout(() => setToast(null), 2300)
  }, [])

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    }
  }, [])

  useEffect(() => {
    if (!guided) return
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (mq.matches) return
    const id = setInterval(() => {
      setSpotlight(bullets[spotIdx]?.key ?? null)
      setSpotIdx((prev) => (prev + 1) % bullets.length)
    }, 3400)
    return () => clearInterval(id)
  }, [guided, spotIdx, bullets])

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (mq.matches) return
    const id = setInterval(() => {
      setMeshMs([
        37 + Math.floor(Math.random() * 11),
        79 + Math.floor(Math.random() * 16),
        122 + Math.floor(Math.random() * 22),
      ])
    }, 3200)
    return () => clearInterval(id)
  }, [])

  const pauseSpotlight = useCallback(() => {
    setGuided(false)
  }, [])

  const handleStageMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = stageRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    el.style.setProperty('--mx', `${(e.clientX - rect.left).toFixed(1)}px`)
    el.style.setProperty('--my', `${(e.clientY - rect.top).toFixed(1)}px`)
  }

  return (
    <article
      id={PREVIEW_ANCHORS[activeNav]}
      className="scroll-mt-20 border-t border-border pt-10 first:border-t-0 first:pt-0 lg:pt-14"
    >
      {/* Intro & Guided Spotlight Bullets */}
      <div className="mb-8 max-w-[820px]">
        <p className="font-mono text-[12px] font-semibold tracking-[0.08em] text-primary">{index}</p>
        <h3 className="mt-2 font-display text-[26px] leading-[1.15] font-semibold tracking-[-0.025em] text-foreground">
          {title}
        </h3>
        <p className="mt-3 text-[15px] leading-[1.6] text-ink-muted">{description}</p>

        <ul className="mt-5 flex flex-col gap-2">
          {bullets.map((bullet) => {
            const isSpot = spotlight === bullet.key
            return (
              <li key={bullet.key}>
                <button
                  type="button"
                  onMouseEnter={() => {
                    pauseSpotlight()
                    setSpotlight(bullet.key)
                  }}
                  onMouseLeave={() => {
                    if (!guided) setSpotlight(null)
                  }}
                  onClick={() => {
                    pauseSpotlight()
                    setSpotlight(bullet.key)
                  }}
                  className={cn(
                    'pw-cp-bullet -ml-2 inline-flex cursor-pointer items-center gap-3 rounded-[8px] border border-transparent px-2.5 py-1.5 text-left text-[14px] leading-[1.45] text-ink-soft transition-all duration-200 hover:border-[#f5b82e]/30 hover:bg-[#f5b82e]/[0.08] hover:text-foreground',
                    isSpot && 'is-spotlit border-[#f5b82e]/35 bg-[#f5b82e]/[0.09] text-foreground',
                  )}
                >
                  <span className="pw-cp-bullet-dot" aria-hidden="true" />
                  <span>{bullet.label}</span>
                </button>
              </li>
            )
          })}
        </ul>
      </div>

      {/* Volumetric Gold Aura + Cursor-Tracking Browser Frame */}
      <div
        ref={stageRef}
        onMouseMove={handleStageMouseMove}
        onPointerDown={() => {
          if (guided) {
            setGuided(false)
            setSpotlight(null)
          }
        }}
        className="pw-cp-stage"
      >
        <div className="pw-cp-aura" aria-hidden="true">
          <div className="pw-cp-aura-grad" />
          <div className="pw-cp-aura-rays" />
          <svg className="pw-cp-aura-grain" preserveAspectRatio="none">
            <filter id={grainId}>
              <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" stitchTiles="stitch" />
              <feColorMatrix type="saturate" values="0" />
            </filter>
            <rect width="100%" height="100%" filter={`url(#${grainId})`} />
          </svg>
        </div>

        <div className="relative overflow-hidden rounded-[12px] bg-[#070709] text-[#f4f4f5] shadow-[0_28px_80px_-20px_rgba(0,0,0,0.85)]">
          {/* Browser Chrome */}
          <div className="flex items-center justify-between border-b border-[#1c1c22] bg-[#0d0d11] px-4 py-2.5">
            <div className="flex items-center gap-3.5">
              <span className="flex items-center gap-1.5" aria-hidden="true">
                <span className="size-[9px] rounded-full bg-[#272730]" />
                <span className="size-[9px] rounded-full bg-[#272730]" />
                <span className="size-[9px] rounded-full bg-[#272730]" />
              </span>
              <span className="font-mono text-[12px] tracking-[0.01em] text-[#a1a1aa]">{url}</span>
            </div>
            <div className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium tracking-[0.06em] text-[#a1a1aa]">
              <span className="pw-cp-dot gold" aria-hidden="true" />
              <span>LIVE</span>
            </div>
          </div>

          {/* Responsive Console Shell (uniform showcase viewport matching Capture 01 un-scrolled layout) */}
          <div className="w-full overflow-x-auto bg-[#070709]">
            <div className="grid h-[820px] min-w-[920px] grid-cols-[212px_minmax(0,1fr)] overflow-hidden bg-[#070709]">
              {/* Left Sidebar */}
              <aside className="flex flex-col justify-between border-r border-[#1c1c22] bg-[#08080b]">
                <div>
                  <div className="flex h-12 items-center gap-2.5 border-b border-[#1c1c22] px-3.5">
                    <span
                      aria-hidden="true"
                      className="flex size-[22px] shrink-0 items-center justify-center rounded-[5px] bg-gradient-to-br from-[#ffe082] to-[#d98a16] shadow-[0_0_12px_-2px_rgba(245,184,46,0.5)]"
                    >
                      <svg
                        width="13"
                        height="13"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="#070709"
                        strokeWidth="2.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <polyline points="22 12 18 12 15 20 9 4 6 12 2 12" />
                      </svg>
                    </span>
                    <span className="text-[13.5px] font-bold tracking-[-0.02em] text-white">PulseWave</span>
                  </div>

                  <div className="px-2.5 py-3.5">
                    <div className="px-2 pb-2 font-mono text-[11px] font-semibold tracking-[0.06em] text-[#8b8b95]">
                      WORKSPACE
                    </div>
                    {NAV_ITEMS.map(({ key, icon: Icon }) => {
                      const isActive = key === activeNav
                      const targetId = PREVIEW_ANCHORS[key]
                      return (
                        <button
                          key={key}
                          type="button"
                          aria-current={isActive ? 'true' : undefined}
                          onClick={() => {
                            if (isActive) {
                              showToast(`Viewing Capture ${index} · ${title}`)
                              return
                            }
                            if (targetId) {
                              const el = document.getElementById(targetId)
                              if (el) {
                                const prefersReduced = window.matchMedia(
                                  '(prefers-reduced-motion: reduce)',
                                ).matches
                                el.scrollIntoView({
                                  behavior: prefersReduced ? 'auto' : 'smooth',
                                  block: 'start',
                                })
                                return
                              }
                            }
                            showToast(`${key} preview coming soon — open /console/settings to explore live`)
                          }}
                          className={cn(
                            'relative mb-0.5 flex w-full cursor-pointer items-center justify-between rounded-[6px] px-2.5 py-[7px] text-left text-[12.5px] font-medium transition-colors',
                            isActive
                              ? 'bg-[#f5b82e]/[0.12] text-[#ffe082]'
                              : 'text-[#a1a1aa] hover:bg-white/[0.05] hover:text-white',
                          )}
                        >
                          {isActive && (
                            <span
                              aria-hidden="true"
                              className="absolute inset-y-1.5 left-0 w-[2px] rounded-full bg-[#f5b82e]"
                            />
                          )}
                          <span className="flex items-center gap-2">
                            <Icon className="size-[14px]" aria-hidden="true" />
                            <span>{key}</span>
                          </span>
                          {key === 'Incidents' && openIncidentsCount > 0 && (
                            <span className="rounded-[4px] border border-[#f87171]/35 bg-[#f87171]/15 px-1.5 py-px font-mono text-[11px] font-semibold text-[#fca5a5]">
                              {openIncidentsCount}
                            </span>
                          )}
                        </button>
                      )
                    })}
                  </div>

                  {/* Probe Mesh Card */}
                  <div className="mx-3 mt-1 rounded-[8px] border border-[#23232b] bg-[#0c0c10] p-3">
                    <div className="mb-2 flex items-center justify-between font-mono text-[11px] font-semibold tracking-[0.05em] text-[#a1a1aa]">
                      <span>PROBE MESH</span>
                      <span className="pw-cp-dot gold" aria-hidden="true" />
                    </div>
                    <div className="flex flex-col gap-1.5 font-mono text-[11.5px] font-medium text-[#b4b4bd]">
                      {(['eu-west', 'us-east', 'ap-south'] as const).map((region, idx) => (
                        <div key={region} className="flex items-center justify-between">
                          <span>{region}</span>
                          <span className="tabular font-semibold text-[#f4f4f5]">{meshMs[idx]}ms</span>
                        </div>
                      ))}
                    </div>
                    <div className="mt-2.5 border-t border-[#23232b] pt-2 font-mono text-[11px] text-[#8b8b95]">
                      self-hosted · 3 regions live
                    </div>
                  </div>
                </div>

                {/* User Footer */}
                <div className="border-t border-[#1c1c22] p-3">
                  <div className="flex items-center gap-2">
                    <div className="flex size-7 shrink-0 items-center justify-center rounded-[5px] bg-gradient-to-br from-[#ffe082] to-[#d98a16] font-mono text-[11px] font-bold text-[#070709]">
                      AM
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[12px] font-semibold text-[#f4f4f5]">Alex Morgan</div>
                      <div className="truncate font-mono text-[11px] text-[#9ca3af]">demo@pulsewave.dev</div>
                    </div>
                    <span className="rounded-[4px] border border-[#f5b82e]/35 bg-[#f5b82e]/12 px-1.5 py-0.5 font-mono text-[10px] font-semibold tracking-[0.03em] text-[#ffe082]">
                      OWNER
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => showToast('Signed in as demo@pulsewave.dev (seeded preview)')}
                    className="mt-2.5 flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-[5px] border border-[#272730] bg-white/[0.03] py-1.5 font-mono text-[11px] font-medium text-[#a1a1aa] transition-colors hover:border-[#3a3a46] hover:text-white"
                  >
                    <LogOutIcon className="size-3.5" aria-hidden="true" />
                    <span>Sign out</span>
                  </button>
                </div>
              </aside>

              {/* Main Workspace Panel */}
              <div className="flex h-full min-h-0 min-w-0 flex-col overflow-hidden bg-[#070709]">
                {/* Top Bar */}
                <div className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-[#1c1c22] bg-[#09090d] px-4">
                  <div className="flex items-baseline gap-2.5">
                    <span className="font-mono text-[11px] font-medium tracking-[0.06em] text-[#8b8b95]">
                      {crumb}
                    </span>
                    <span className="text-[14px] font-semibold tracking-[-0.015em] text-white">
                      {pageTitle}
                    </span>
                  </div>

                  <div className="flex items-center gap-2.5">
                    {onSearchChange ? (
                      <div className="flex items-center gap-1.5 rounded-[6px] border border-[#272730] bg-[#0d0d11] px-2.5 py-1">
                        <input
                          ref={searchInputRef}
                          type="text"
                          value={searchValue ?? ''}
                          onChange={(e) => onSearchChange(e.target.value)}
                          placeholder={searchPlaceholder}
                          aria-label={searchPlaceholder}
                          className="w-[125px] bg-transparent text-[12px] text-[#f4f4f5] placeholder-[#71717a] outline-none"
                        />
                        <span className="rounded bg-[#1c1c22] px-1.5 py-px font-mono text-[10px] font-medium text-[#a1a1aa]">
                          ⌘K
                        </span>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => showToast('Demo preview — open /console to search live monitors')}
                        className="flex cursor-pointer items-center gap-3 rounded-[6px] border border-[#272730] bg-[#0d0d11] px-2.5 py-1 text-[12px] text-[#8b8b95] transition-colors hover:border-[#f5b82e]/35 hover:text-[#d4d4d8]"
                      >
                        <span>{searchPlaceholder}</span>
                        <span className="rounded bg-[#1c1c22] px-1.5 py-px font-mono text-[10px] font-medium text-[#a1a1aa]">
                          ⌘K
                        </span>
                      </button>
                    )}

                    <div className="hidden items-center gap-1.5 rounded-[6px] border border-[#34d399]/30 bg-[#34d399]/[0.08] px-2.5 py-1 font-mono text-[11px] font-medium tracking-[0.04em] text-[#b4b4bd] xl:flex">
                      <span className="pw-cp-dot emerald" aria-hidden="true" />
                      <span>
                        LIVE STREAM / <strong className="font-semibold text-[#34d399]">CONNECTED</strong>
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={
                        onNewMonitorClick ??
                        (() => showToast('Demo workspace is read-only · Open /console to create monitors'))
                      }
                      className="cursor-pointer rounded-[6px] bg-gradient-to-br from-[#ffe082] to-[#f5b82e] px-3 py-1.5 text-[12px] font-semibold text-[#070709] transition-opacity hover:opacity-90"
                    >
                      + New monitor
                    </button>
                  </div>
                </div>

                {topbarExtra}

                {/* Body Content */}
                <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden p-4 sm:p-5">
                  {children({ spotlight, showToast, pauseSpotlight })}

                  {/* Scoped Toast inside Browser Frame */}
                  <div
                    role="status"
                    aria-live="polite"
                    className={cn(
                      'pointer-events-none fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-[8px] border border-[#f5b82e]/45 bg-[#121218] px-3.5 py-2 font-mono text-[11.5px] text-[#ffe082] shadow-[0_14px_36px_-8px_rgba(0,0,0,0.85)] transition-all duration-200',
                      toast ? 'translate-y-0 opacity-100' : 'translate-y-2.5 opacity-0',
                    )}
                  >
                    <span className="pw-cp-dot gold" aria-hidden="true" />
                    <span>{toast}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <p className="mt-3.5 font-mono text-[11px] tracking-[0.1em] text-ink-subtle uppercase">{caption}</p>
    </article>
  )
}
