import Link from 'next/link'
import {
  ActivityIcon,
  ArrowRightIcon,
  BracesIcon,
  GlobeIcon,
  MailIcon,
  WebhookIcon,
  type LucideIcon,
} from 'lucide-react'
import { ObservabilityEngine } from '@/components/landing/observability-engine'
import { StackMarquee } from '@/components/landing/stack-marquee'
import { ProbeTabs } from '@/components/landing/probe-tabs'
import { SiteHeader } from '@/components/landing/site-header'
import { PlatformFeatures } from '@/components/landing/platform-features'
import { CtaBanner } from '@/components/landing/cta-banner'
import { SiteFooter } from '@/components/landing/site-footer'
import { formatNumber } from '@/lib/format'
import { cn } from '@/lib/utils'

interface LandingPageProps {
  facts: { monitors: number; checks: number; openIncidents: number }
}

/**
 * Corner "+" where a horizontal section rule crosses the frame's side rail.
 * Tick arms are 1px elements anchored to the same edges as the rules, so the
 * cross always sits exactly on the intersection (desktop only, where rails show).
 */
function CornerTicks({ edge }: { edge: 'top' | 'bottom' }) {
  // Absolute children anchor to the section's padding box, which starts one pixel
  // inside its top border — so top ticks shift up by exactly that border.
  const edgeClass = edge === 'top' ? '-top-px' : 'bottom-0'
  return (
    <>
      <span aria-hidden="true" className={cn('pointer-events-none absolute left-0 hidden lg:block', edgeClass)}>
        <span className="absolute top-0 -left-2 h-px w-[17px] bg-border" />
        <span className="absolute top-[-8px] left-0 h-[17px] w-px bg-border" />
      </span>
      <span aria-hidden="true" className={cn('pointer-events-none absolute right-0 hidden lg:block', edgeClass)}>
        <span className="absolute top-0 -right-2 h-px w-[17px] bg-border" />
        <span className="absolute top-[-8px] right-0 h-[17px] w-px bg-border" />
      </span>
    </>
  )
}

function FrameSection({
  id,
  className,
  ticks = true,
  bottomTicks = false,
  opaque = true,
  children,
}: {
  id?: string
  className?: string
  ticks?: boolean
  bottomTicks?: boolean
  /** Sections are opaque canvas so they slide over the fixed pulse layer. */
  opaque?: boolean
  children: React.ReactNode
}) {
  return (
    <section
      id={id}
      className={cn('relative z-10 scroll-mt-[92px]', opaque && 'bg-background', ticks && 'border-t border-border', className)}
    >
      {/* the frame's vertical rails: 1px rules on the section edges, flush with the dividers */}
      <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 hidden w-px bg-border lg:block" />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 hidden w-px bg-border lg:block"
      />
      {ticks && <CornerTicks edge="top" />}
      {bottomTicks && <CornerTicks edge="bottom" />}
      {children}
    </section>
  )
}

const QUOTES: { quote: string; name: string; handle: string; initials: string }[] = [
  {
    quote:
      'The ruled overview replaced three tabs of our old dashboard. If an endpoint is down, it is the only thing that glows on the page.',
    name: 'Alex Morgan',
    handle: '@alexmorgan · owner',
    initials: 'AM',
  },
  {
    quote:
      'Threshold confirmation is the feature I did not know I needed. We stopped paging on single timeouts within the first week.',
    name: 'Priya Shah',
    handle: '@priyashah · SRE lead',
    initials: 'PS',
  },
  {
    quote:
      'A log-scale latency axis sounds like a detail until you are staring at a 200 ms baseline and a 6 s timeout on the same chart.',
    name: 'Daniel Okafor',
    handle: '@danokafor · platform engineer',
    initials: 'DO',
  },
  {
    quote:
      'Every incident carries its root cause, failure count and recovery window. Writing the post-mortem takes minutes, not hours.',
    name: 'Mei Chen',
    handle: '@meichen · incident commander',
    initials: 'MC',
  },
]

const PROTOCOLS: { label: string; icon: LucideIcon }[] = [
  { label: 'HTTP', icon: GlobeIcon },
  { label: 'API', icon: BracesIcon },
  { label: 'PING', icon: ActivityIcon },
]

const DESTINATIONS: { label: string; icon: LucideIcon }[] = [
  { label: 'Webhook', icon: WebhookIcon },
  { label: 'Email', icon: MailIcon },
]

const SHOWCASE: {
  src: string
  path: string
  index: string
  title: string
  copy: string
  points: string[]
}[] = [
  {
    src: '/shots/overview.png',
    path: '/console',
    index: '01',
    title: 'Overview',
    copy: 'The whole fleet on one ruled page: four hairline KPI cells sit above the aggregate latency panel and the monitor explorer.',
    points: [
      'KPI cells for monitors, operational count, open outages and average response time',
      'Aggregate latency on a log scale in 30-minute buckets, with 6h / 12h / 24h range tabs',
      'Searchable, filterable monitor table with status tags, latest latency and quick actions',
    ],
  },
  {
    src: '/shots/monitor-detail.png',
    path: '/console/monitors/checkout-flow',
    index: '02',
    title: 'Monitor detail',
    copy: 'One endpoint, end to end. Identity and controls at the top, the response-time trend beneath, then three underline tabs for the raw evidence.',
    points: [
      'Status, protocol and consecutive-failure tags with inline Run check, Edit and Pause controls',
      'Log-scale response chart whose hover tooltip carries the status code for every probe',
      'Checks history, incident timeline and alert channels in a single tabbed panel',
    ],
  },
  {
    src: '/shots/incidents.png',
    path: '/console/incidents',
    index: '03',
    title: 'Incidents',
    copy: 'A fleet-wide timeline ordered newest first, with status tabs that carry live counts and rows that stay dense enough to scan.',
    points: [
      'Filter tabs for All, Confirmed, Suspected and Resolved with counts',
      'Root cause, failure count and duration on every entry',
      'UTC start and resolve stamps ready to paste into a post-mortem',
    ],
  },
]

export function LandingPage({ facts }: LandingPageProps) {
  return (
    <div className="relative min-h-dvh overflow-x-clip bg-background">
      <SiteHeader />

      {/* ── Hero — the engine stage is the hero background ───── */}
      <section className="hero-stage dark relative z-10 overflow-hidden border-b border-border text-foreground">
        <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6">
          <div className="relative">
            {/* frame rails, continuous with the ruled sections below */}
            <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 hidden w-px bg-border lg:block" />
            <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 hidden w-px bg-border lg:block" />
            <div className="grid grid-cols-1 items-center gap-10 px-5 pb-12 pt-12 sm:px-10 sm:pt-16 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-10 lg:pb-14 lg:pt-16">
              {/* Left: hero copy */}
              <div className="flex flex-col items-start">
                <p className="rise eyebrow inline-flex items-center gap-2 text-primary">
                  <span className="relative flex size-1.5" aria-hidden="true">
                    <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-60 motion-reduce:hidden" />
                    <span className="relative inline-flex size-1.5 rounded-full bg-primary" />
                  </span>
                  Self-hosted uptime &amp; incident engine
                </p>
                <h1 className="rise mt-4 font-display text-[40px] leading-[1.02] font-medium tracking-[-0.035em] text-balance sm:text-[52px] sm:leading-[1.04] sm:tracking-[-2.4px] xl:text-[58px]">
                  The Observability Console for Platform Teams
                </h1>
                <p className="rise mt-5 max-w-[520px] text-[16px] leading-[26px] text-ink-soft sm:text-[17px] sm:leading-[28px]">
                  Probe every HTTP, API and PING endpoint on your schedule. Confirm real outages before anyone gets
                  paged, route incidents to the people who fix them — and keep every check on your own infrastructure.
                </p>

                <div className="rise mt-7 flex flex-wrap items-center gap-3">
                  {/* button-primary-glow: canvas fill inside a flowing 3px gold ring */}
                  <span className="flow-ring">
                    <Link
                      href="/console"
                      className="relative z-[1] inline-flex h-[38px] items-center gap-2 rounded-[8px] bg-background px-4 text-base font-medium text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
                    >
                      Open the Console
                      <ArrowRightIcon className="size-4" aria-hidden="true" />
                    </Link>
                  </span>
                  <a
                    href="#how"
                    className="inline-flex h-[38px] items-center rounded-[8px] border border-border bg-background px-4 text-base font-medium text-foreground transition-colors hover:bg-foreground/[0.05]"
                  >
                    See how it works
                  </a>
                </div>

                <div className="rise mt-8 w-full max-w-[560px]">
                  <ProbeTabs />
                </div>
                <p className="mt-4 font-mono text-[12px] leading-[16px] tracking-[0.3px] text-ink-subtle uppercase">
                  demo workspace · demo@pulsewave.dev / pulsewave123
                </p>
              </div>

              {/* Right: isometric observability engine */}
              <ObservabilityEngine />
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6">
        {/* ── Stack strip (logo-strip analog) ──────────────────── */}
        <FrameSection>
          <p className="px-6 pt-10 pb-2 text-center text-base text-foreground">
            Probing every layer of the stack you run
          </p>
          <StackMarquee />
        </FrameSection>

        {/* ── Statement ────────────────────────────────────────── */}
        <FrameSection id="how">
          <div className="flex min-h-[260px] items-center justify-center px-6 py-16 sm:min-h-[361px] sm:px-10">
            <h2 className="max-w-[820px] text-center font-display text-[32px] leading-[1.08] font-medium tracking-[-0.022em] text-balance sm:text-[48px] sm:leading-[48px] sm:tracking-[-1.2px]">
              Four stages. No black boxes.
            </h2>
          </div>
        </FrameSection>

        {/* ── Feature cells ────────────────────────────────────── */}
        <FrameSection id="platform">
          <PlatformFeatures />
        </FrameSection>

        {/* ── Inside the console ───────────────────────────────── */}
        <FrameSection id="console">
          <div className="mx-auto max-w-[1200px] px-5 py-20 sm:px-10 sm:py-24">
            <div className="max-w-[720px]">
              <h2 className="font-display text-[32px] leading-[1.08] font-medium tracking-[-0.022em] text-balance sm:text-[40px] sm:leading-[44px] sm:tracking-[-1px]">
                A console built for the person on call
              </h2>
              <p className="mt-4 text-[17px] leading-[28px] text-ink-muted sm:text-[18px]">
                Real captures from the console running in this preview, populated by the seeded demo workspace. Each
                screen is shown at full width with what to look for.
              </p>
            </div>

            <div className="mt-14 flex flex-col gap-16 sm:gap-20">
              {SHOWCASE.map((shot) => (
                <article
                  key={shot.src}
                  className="grid grid-cols-1 gap-6 border-t border-border pt-8 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)] lg:gap-10 lg:pt-10"
                >
                  <div>
                    <p className="eyebrow text-primary">{shot.index}</p>
                    <h3 className="mt-3 font-display text-[24px] leading-[28px] font-medium tracking-[-0.01em]">
                      {shot.title}
                    </h3>
                    <p className="mt-3 text-[15px] leading-[26px] text-ink-muted">{shot.copy}</p>
                    <ul className="mt-5 flex flex-col gap-2.5">
                      {shot.points.map((point) => (
                        <li key={point} className="flex gap-2.5 text-sm leading-6 text-ink-soft">
                          <span aria-hidden="true" className="mt-[9px] size-1.5 shrink-0 rounded-full bg-primary" />
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <figure>
                    <div className="overflow-hidden rounded-[8px] border border-border bg-surface">
                      <div className="flex h-9 items-center gap-2 border-b border-border px-3">
                        <span className="flex gap-1.5" aria-hidden="true">
                          <span className="size-2 rounded-full bg-border" />
                          <span className="size-2 rounded-full bg-border" />
                          <span className="size-2 rounded-full bg-border" />
                        </span>
                        <span className="ml-2 truncate font-mono text-[11px] text-ink-subtle">
                          pulsewave.dev{shot.path}
                        </span>
                      </div>
                      <img
                        src={shot.src}
                        alt={`PulseWave console — ${shot.title}`}
                        loading="lazy"
                        className="block w-full"
                      />
                    </div>
                    <figcaption className="mt-3 font-mono text-[11px] tracking-[0.3px] text-ink-subtle uppercase">
                      Capture {shot.index} · {shot.title} · 1440px viewport
                    </figcaption>
                  </figure>
                </article>
              ))}
            </div>
          </div>
        </FrameSection>

        {/* ── Stats ────────────────────────────────────────────── */}
        <FrameSection>
          <div className="mx-auto max-w-[900px] px-6 py-20 text-center sm:px-10 sm:py-24">
            <h2 className="font-display text-[32px] leading-[1.08] font-medium tracking-[-0.022em] text-balance sm:text-[40px] sm:leading-[48px] sm:tracking-[-1px]">
              Numbers straight from the probe loop
            </h2>
            <div className="mt-10 flex flex-wrap items-start justify-center gap-x-20 gap-y-8">
              <div>
                <p className="font-display text-[44px] leading-none font-medium tracking-[-0.03em] sm:text-[48px]">
                  10s
                </p>
                <p className="mt-3 text-[17px] leading-[28px] text-ink-muted">fastest probe interval</p>
              </div>
              <div>
                <p className="font-display text-[44px] leading-none font-medium tracking-[-0.03em] sm:text-[48px]">
                  24h
                </p>
                <p className="mt-3 text-[17px] leading-[28px] text-ink-muted">rolling history per monitor</p>
              </div>
              <div>
                <p className="font-display text-[44px] leading-none font-medium tracking-[-0.03em] sm:text-[48px]">
                  {formatNumber(facts.checks)}
                </p>
                <p className="mt-3 text-[17px] leading-[28px] text-ink-muted">checks tracked in this workspace</p>
              </div>
            </div>
          </div>
        </FrameSection>

        {/* ── Quotes masonry (testimonial-card) ─────────────────── */}
        <FrameSection>
          <div className="px-5 py-20 sm:px-10 sm:py-24">
            <h2 className="text-center font-display text-[32px] leading-[1.08] font-medium tracking-[-0.022em] sm:text-[40px] sm:leading-[48px] sm:tracking-[-1px]">
              Notes from the on-call rotation
            </h2>
            <p className="mt-3 text-center font-mono text-[12px] tracking-[0.3px] text-ink-subtle uppercase">
              sample quotes from the demo workspace personas
            </p>

            <div className="mx-auto mt-12 grid max-w-[1200px] grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
              {QUOTES.map((quote) => (
                <figure
                  key={quote.handle}
                  className="flex h-full flex-col rounded-[8px] border border-border bg-surface p-7"
                >
                  <blockquote className="flex-1 text-[16px] leading-[26px] text-ink-soft">“{quote.quote}”</blockquote>
                  <figcaption className="mt-6 flex items-center gap-3">
                    <span
                      className="gold-texture grid size-12 shrink-0 place-items-center rounded-[4px] font-mono text-[13px] font-semibold text-[#1a1204]"
                      aria-hidden="true"
                    >
                      {quote.initials}
                    </span>
                    <span className="min-w-0">
                      <span className="block font-mono text-[14px] leading-[20px] text-ink-muted">{quote.name}</span>
                      <span className="block truncate text-[14px] leading-[20px] text-foreground">{quote.handle}</span>
                    </span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </FrameSection>

        {/* ── Coverage grid (sponsor-grid analog) ──────────────── */}
        <FrameSection>
          <div className="mx-auto max-w-[1100px] px-5 py-20 sm:px-10 sm:py-24">
            <p className="text-center font-mono text-[12px] tracking-[0.3px] text-ink-subtle uppercase">
              Probe protocols
            </p>
            <div className="mt-6 grid grid-cols-1 gap-px border border-border bg-border sm:grid-cols-3">
              {PROTOCOLS.map(({ label, icon: Icon }) => (
                <div
                  key={label}
                  className="flex h-[96px] items-center justify-center gap-2 bg-background font-mono text-[12px] tracking-[0.3px] text-ink-muted uppercase"
                >
                  <Icon className="size-4 text-ink-subtle" aria-hidden="true" />
                  {label}
                </div>
              ))}
            </div>

            <p className="mt-12 text-center font-mono text-[12px] tracking-[0.3px] text-ink-subtle uppercase">
              Alert destinations
            </p>
            <div className="mt-6 grid grid-cols-1 gap-px border border-border bg-border sm:grid-cols-2">
              {DESTINATIONS.map(({ label, icon: Icon }) => (
                <div
                  key={label}
                  className="flex h-[96px] items-center justify-center gap-2 bg-background font-mono text-[12px] tracking-[0.3px] text-ink-muted uppercase"
                >
                  <Icon className="size-4 text-ink-subtle" aria-hidden="true" />
                  {label}
                </div>
              ))}
            </div>
          </div>
        </FrameSection>

        {/* ── Volumetric CTA Banner ────────────────────────────── */}
        <FrameSection id="get-started" bottomTicks>
          <CtaBanner facts={facts} />
        </FrameSection>
      </div>

      {/* ── Footer ─────────────────────────────────────────────── */}
      <SiteFooter />
    </div>
  )
}
