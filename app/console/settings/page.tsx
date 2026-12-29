import type { Metadata } from 'next'
import { InfoIcon } from 'lucide-react'
import { SettingsForm } from '@/components/settings/settings-form'
import { getCurrentUser } from '@/lib/auth'
import { getSettings } from '@/lib/store'

export const metadata: Metadata = {
  title: 'Settings',
  description: 'Manage your PulseWave profile, probe defaults and incident notification preferences.',
}

function initialsOf(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}

export default async function SettingsPage() {
  const [user, settings] = await Promise.all([getCurrentUser(), Promise.resolve(getSettings())])

  return (
    <div className="grid gap-6 lg:grid-cols-[0.85fr_1.15fr] lg:items-start">
      <section aria-labelledby="profile-heading" className="panel-card">
        <div className="border-b border-border px-5 py-4">
          <h2 id="profile-heading" className="font-display text-[24px] leading-[28px] font-medium tracking-[-0.01em]">
            Profile
          </h2>
          <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
            The identity attached to every probe and alert in this workspace.
          </p>
        </div>

        <div className="flex flex-col gap-5 p-5">
          <div className="flex items-center gap-3">
            <span className="gold-texture grid size-12 shrink-0 place-items-center rounded-[4px] font-mono text-sm font-semibold text-[#1a1204]">
              {initialsOf(user?.name ?? 'PulseWave')}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{user?.name}</p>
              <p className="truncate font-mono text-xs text-muted-foreground">{user?.email}</p>
            </div>
            <span className="ml-auto rounded-[4px] border border-border bg-muted/60 px-1.5 py-0.5 font-mono text-[10px] tracking-[0.08em] text-muted-foreground uppercase">
              {user?.role}
            </span>
          </div>

          <dl className="flex flex-col gap-3 border-t border-border pt-4 text-sm">
            <div className="flex items-center justify-between gap-4">
              <dt className="text-muted-foreground">Sign-in method</dt>
              <dd className="font-mono text-xs">Email + password</dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-muted-foreground">Session</dt>
              <dd className="font-mono text-xs">Signed http-only cookie</dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-muted-foreground">Workspace</dt>
              <dd className="font-mono text-xs">pulsewave / production</dd>
            </div>
          </dl>

          <div className="flex items-start gap-2.5 rounded-[8px] border border-border bg-muted/40 p-3.5">
            <InfoIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <p className="text-xs leading-relaxed text-muted-foreground">
              This preview keeps monitors, checks, incidents and accounts in memory, so everything resets when the server
              restarts. Swap <span className="font-mono text-foreground/80">lib/mock-data.ts</span> for a REST API or
              database to persist it.
            </p>
          </div>
        </div>
      </section>

      <SettingsForm settings={settings} />
    </div>
  )
}
