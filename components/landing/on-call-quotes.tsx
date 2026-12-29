'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { cn } from '@/lib/utils'

interface QuoteItem {
  id: string
  before: string
  highlight: string
  after: string
  name: string
  handle: string
  role: string
  initials: string
}

const QUOTES: QuoteItem[] = [
  {
    id: 'alex',
    before: 'The ruled overview replaced three tabs of our old dashboard. ',
    highlight: 'If an endpoint is down, it is the only thing that glows on the page.',
    after: '',
    name: 'Alex Morgan',
    handle: '@alexmorgan',
    role: '· owner',
    initials: 'AM',
  },
  {
    id: 'priya',
    before: 'Threshold confirmation is the feature I did not know I needed. ',
    highlight: 'We stopped paging on single timeouts within the first week.',
    after: '',
    name: 'Priya Shah',
    handle: '@priyashah',
    role: '· SRE lead',
    initials: 'PS',
  },
  {
    id: 'daniel',
    before: 'A log-scale latency axis sounds like a detail until ',
    highlight: 'you are staring at a 200 ms baseline and a 6 s timeout on the same chart.',
    after: '',
    name: 'Daniel Okafor',
    handle: '@danokafor',
    role: '· platform engineer',
    initials: 'DO',
  },
  {
    id: 'mei',
    before: 'Every incident carries its root cause, failure count and recovery window. ',
    highlight: 'Writing the post-mortem takes minutes, not hours.',
    after: '',
    name: 'Mei Chen',
    handle: '@meichen',
    role: '· incident commander',
    initials: 'MC',
  },
]

function SparklineSignature() {
  const pathRef = useRef<SVGPathElement>(null)
  const dotRef = useRef<SVGCircleElement>(null)

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (mq.matches) return
    const pathEl = pathRef.current
    const dotEl = dotRef.current
    if (!pathEl || !dotEl) return

    const len = pathEl.getTotalLength()
    let progress = 0
    let last = performance.now()
    let rafId = 0

    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      progress = (progress + dt * 0.42) % 1
      const pt = pathEl.getPointAtLength(progress * len)
      dotEl.setAttribute('cx', pt.x.toFixed(2))
      dotEl.setAttribute('cy', pt.y.toFixed(2))
      rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [])

  return (
    <div className="flex shrink-0 flex-col items-end gap-1 pt-0.5 opacity-60 transition-opacity group-hover:opacity-100 group-[.is-active]:opacity-100" aria-hidden="true">
      <svg className="h-5 w-12 overflow-visible" viewBox="0 0 48 20">
        <path
          ref={pathRef}
          d="M 1 16 L 14 16 L 20 15 L 26 16 L 31 3 L 36 16 L 47 16"
          fill="none"
          stroke="rgba(245, 158, 11, 0.78)"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle
          ref={dotRef}
          cx="1"
          cy="16"
          r="2.4"
          fill="#fef08a"
          className="opacity-0 transition-opacity group-hover:opacity-100 group-[.is-active]:opacity-100"
        />
      </svg>
      <span className="font-mono text-[8.5px] tracking-[0.08em] text-ink-subtle group-hover:text-primary group-[.is-active]:text-primary">
        LOG · 6s
      </span>
    </div>
  )
}

export function OnCallQuotes() {
  const grainId = useId()
  const [activeIdx, setActiveIdx] = useState(0)
  const [pinnedIdx, setPinnedIdx] = useState<number | null>(null)
  const [hovering, setHovering] = useState(false)
  const [priyaBlip, setPriyaBlip] = useState(false)
  const [meiStep, setMeiStep] = useState(0)

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (mq.matches || hovering || pinnedIdx !== null) return
    const id = setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % QUOTES.length)
    }, 4500)
    return () => clearInterval(id)
  }, [hovering, pinnedIdx])

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (mq.matches) return
    let step = 0
    const id = setInterval(() => {
      step = (step + 1) % 3
      setPriyaBlip(step === 1)
    }, 1500)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (mq.matches) return
    const id = setInterval(() => {
      setMeiStep((prev) => (prev + 1) % 3)
    }, 1300)
    return () => clearInterval(id)
  }, [])

  return (
    <div className="px-5 py-20 sm:px-10 sm:py-24">
      <h2 className="text-center font-display text-[32px] leading-[1.08] font-medium tracking-[-0.022em] sm:text-[40px] sm:leading-[48px] sm:tracking-[-1px]">
        Notes from the on-call rotation
      </h2>
      <p className="mt-3 text-center font-mono text-[12px] tracking-[0.3px] text-ink-subtle uppercase">
        sample quotes from the demo workspace personas
      </p>

      <div
        onMouseEnter={() => setHovering(true)}
        onMouseLeave={() => setHovering(false)}
        className="mx-auto mt-12 grid max-w-[1040px] grid-cols-1 gap-5 md:grid-cols-2"
      >
        {QUOTES.map((q, idx) => {
          const isActive = activeIdx === idx
          return (
            <article
              key={q.id}
              tabIndex={0}
              onClick={() => {
                setPinnedIdx((p) => (p === idx ? null : idx))
                setActiveIdx(idx)
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  setPinnedIdx((p) => (p === idx ? null : idx))
                  setActiveIdx(idx)
                }
              }}
              onMouseMove={(e) => {
                const rect = e.currentTarget.getBoundingClientRect()
                e.currentTarget.style.setProperty('--mx', `${(e.clientX - rect.left).toFixed(1)}px`)
                e.currentTarget.style.setProperty('--my', `${(e.clientY - rect.top).toFixed(1)}px`)
              }}
              className={cn(
                'pw-oc-card group flex cursor-pointer flex-col justify-between rounded-[12px] border border-border bg-surface p-7 outline-none focus-visible:ring-2 focus-visible:ring-ring/60',
                isActive && 'is-active bg-card',
              )}
            >
              <div className="relative z-[1] mb-6 flex items-start justify-between gap-4">
                <blockquote className="flex-1 text-[14.5px] leading-[1.65] text-ink-muted">
                  “{q.before}
                  <span
                    className={cn(
                      'transition-colors duration-300',
                      isActive ? 'text-foreground' : 'group-hover:text-foreground',
                    )}
                  >
                    {q.highlight}
                  </span>
                  {q.after}”
                </blockquote>

                {idx === 0 && (
                  <div
                    aria-hidden="true"
                    className="flex shrink-0 flex-col items-end gap-1 pt-0.5 opacity-60 transition-opacity group-hover:opacity-100 group-[.is-active]:opacity-100"
                  >
                    <div className="flex w-[34px] flex-col gap-[3px]">
                      <span className="pw-oc-bar bg-foreground/15" />
                      <span className="pw-oc-bar bg-foreground/15" />
                      <span className="pw-oc-bar is-down bg-foreground/20" />
                      <span className="pw-oc-bar bg-foreground/15" />
                    </div>
                    <span className="font-mono text-[8.5px] tracking-[0.08em] text-ink-subtle group-hover:text-primary group-[.is-active]:text-primary">
                      1 DOWN
                    </span>
                  </div>
                )}

                {idx === 1 && (
                  <div
                    aria-hidden="true"
                    className="flex shrink-0 flex-col items-end gap-1 pt-0.5 opacity-60 transition-opacity group-hover:opacity-100 group-[.is-active]:opacity-100"
                  >
                    <div className="flex items-center gap-[3px]">
                      <span
                        className={cn(
                          'pw-oc-pip border border-border bg-foreground/10',
                          priyaBlip && 'is-blip',
                        )}
                      />
                      <span className="pw-oc-pip border border-border bg-foreground/10" />
                      <span className="pw-oc-pip border border-border bg-foreground/10" />
                    </div>
                    <span className="font-mono text-[8.5px] tracking-[0.08em] text-ink-subtle group-hover:text-primary group-[.is-active]:text-primary">
                      {priyaBlip ? '1/3 BLIP' : 'SUPPRESSED'}
                    </span>
                  </div>
                )}

                {idx === 2 && <SparklineSignature />}

                {idx === 3 && (
                  <div
                    aria-hidden="true"
                    className="flex shrink-0 flex-col items-end gap-1 pt-0.5 opacity-60 transition-opacity group-hover:opacity-100 group-[.is-active]:opacity-100"
                  >
                    <div className="font-mono text-[8.5px] tracking-[0.05em] whitespace-nowrap text-ink-subtle">
                      <span className={cn(meiStep === 0 && 'font-semibold text-primary')}>OPEN</span>→
                      <span className={cn(meiStep === 1 && 'font-semibold text-primary')}>3/3</span>→
                      <span className={cn(meiStep === 2 && 'font-semibold text-success')}>
                        RESOLVED
                      </span>
                    </div>
                    <span className="font-mono text-[8.5px] tracking-[0.08em] text-ink-subtle group-hover:text-primary group-[.is-active]:text-primary">
                      TIMELINE
                    </span>
                  </div>
                )}
              </div>

              <div className="relative z-[1] flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className="gold-texture relative grid size-11 shrink-0 place-items-center overflow-hidden rounded-[6px] font-mono text-[12px] font-bold text-[#1a1204]"
                >
                  <svg className="pointer-events-none absolute inset-0 size-full opacity-35 mix-blend-overlay" preserveAspectRatio="none">
                    <filter id={`${grainId}-${q.id}`}>
                      <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" stitchTiles="stitch" />
                      <feColorMatrix type="saturate" values="0" />
                    </filter>
                    <rect width="100%" height="100%" filter={`url(#${grainId}-${q.id})`} />
                  </svg>
                  <span className="relative z-[1]">{q.initials}</span>
                </span>
                <span className="min-w-0">
                  <span className="block font-mono text-[13.5px] leading-[19px] text-ink-soft">
                    {q.name}
                  </span>
                  <span className="block truncate text-[13px] leading-[19px] text-ink-muted">
                    <span className="text-foreground">{q.handle}</span> {q.role}
                  </span>
                </span>
              </div>
            </article>
          )
        })}
      </div>
    </div>
  )
}
