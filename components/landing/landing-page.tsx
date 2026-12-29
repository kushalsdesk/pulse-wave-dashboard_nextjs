import Link from 'next/link'
import { ArrowRightIcon } from 'lucide-react'
import { ObservabilityEngine } from '@/components/landing/observability-engine'
import { StackMarquee } from '@/components/landing/stack-marquee'
import { ProbeTabs } from '@/components/landing/probe-tabs'
import { SiteHeader } from '@/components/landing/site-header'
import { PlatformFeatures } from '@/components/landing/platform-features'
import { CtaBanner } from '@/components/landing/cta-banner'
import { SiteFooter } from '@/components/landing/site-footer'
import { OverviewPreview } from '@/components/landing/console-preview/overview-preview'
import { MonitorDetailPreview } from '@/components/landing/console-preview/monitor-detail-preview'
import { IncidentsPreview } from '@/components/landing/console-preview/incidents-preview'
import { OnCallQuotes } from '@/components/landing/on-call-quotes'
import { ProtocolConduit } from '@/components/landing/protocol-conduit'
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

            <div className="mt-14 flex flex-col gap-20 border-t border-border pt-10 sm:gap-24 sm:pt-12">
              <OverviewPreview facts={facts} />
              <MonitorDetailPreview />
              <IncidentsPreview />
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

        {/* ── Quotes masonry (2x2 interactive cards) ────────────── */}
        <FrameSection>
          <OnCallQuotes />
        </FrameSection>

        {/* ── Protocol Conduit (HTTP/API/PING -> 3/3 -> Webhook/Email) */}
        <FrameSection>
          <ProtocolConduit />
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
