'use client'

import { DesktopSidebar, MobileSidebar } from '@/components/dashboard/sidebar'
import { Topbar } from '@/components/dashboard/topbar'
import { MonitorFormDialog } from '@/components/monitors/monitor-form-dialog'
import type { User } from '@/lib/mock-data'

interface DashboardShellProps {
  user: User
  activeIncidents: number
  children: React.ReactNode
}

export function DashboardShell({ user, activeIncidents, children }: DashboardShellProps) {
  return (
    <div className="relative flex min-h-dvh">
      <DesktopSidebar user={user} activeIncidents={activeIncidents} />
      <MobileSidebar user={user} activeIncidents={activeIncidents} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
      </div>
      <MonitorFormDialog />
    </div>
  )
}
