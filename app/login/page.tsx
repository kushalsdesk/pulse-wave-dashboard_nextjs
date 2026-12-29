import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { BellRingIcon, GaugeIcon, RadarIcon } from 'lucide-react'
import { AuthForm } from '@/components/auth/auth-form'
import { PulseWordmark } from '@/components/brand/logo'
import { getCurrentUser } from '@/lib/auth'

export const metadata: Metadata = {
  title: 'Sign in',
  description: 'Sign in to the PulseWave observability console.',
}

const HIGHLIGHTS = [
  { icon: RadarIcon, title: 'Probes every 10 seconds', copy: 'HTTP, API and PING checks from a self-hosted runner.' },
  { icon: GaugeIcon, title: 'Latency with context', copy: 'p95 trends beside every status code and failure.' },
  { icon: BellRingIcon, title: 'Incidents that route', copy: 'Threshold confirmation, timelines and webhook or email alerts.' },
]

export default async function LoginPage() {
  const user = await getCurrentUser()
  if (user) redirect('/console')

  return (
    <main className="grid min-h-dvh lg:grid-cols-[1.05fr_0.95fr]">
      {/* Left: the gold texture band, dark ink */}
      <section className="gold-texture relative hidden flex-col justify-between overflow-hidden p-10 text-[#1a1204] lg:flex xl:p-14">
        <PulseWordmark />

        <div className="relative max-w-[520px]">
          <p className="font-mono text-[12px] leading-4 tracking-[0.3px] text-[#1a1204]/70 uppercase">
            Uptime · Latency · Incidents
          </p>
          <h2 className="mt-5 text-[40px] leading-[1.06] font-medium tracking-[-0.03em] text-balance xl:text-[52px]">
            Know before your customers do.
          </h2>
          <p className="mt-5 max-w-[440px] text-[17px] leading-[28px] text-[#1a1204]/80">
            PulseWave watches every endpoint on the interval you choose, confirms what is really down, and tells the
            right people the moment it matters.
          </p>
        </div>

        <ul className="relative flex flex-col divide-y divide-[#1a1204]/15 border-y border-[#1a1204]/15">
          {HIGHLIGHTS.map((item) => (
            <li key={item.title} className="flex items-start gap-3 py-4">
              <item.icon className="mt-1 size-4 shrink-0 text-[#1a1204]/70" aria-hidden="true" />
              <span>
                <span className="block text-[15px] leading-6 font-medium">{item.title}</span>
                <span className="block text-sm leading-6 text-[#1a1204]/75">{item.copy}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* Right: the docs shell — white canvas, black ink, gold accent */}
      <section className="flex flex-col items-center justify-center border-border px-6 py-12 sm:px-10 lg:border-l">
        <div className="mb-9 lg:hidden">
          <PulseWordmark />
        </div>
        <AuthForm />
        <p className="mt-10 font-mono text-[12px] leading-4 tracking-[0.3px] text-ink-subtle uppercase">
          Self-hosted · sessions signed with http-only cookies
        </p>
      </section>
    </main>
  )
}
