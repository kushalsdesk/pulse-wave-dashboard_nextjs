import { redirect } from 'next/navigation'
import { DashboardShell } from '@/components/dashboard/shell'
import { getCurrentUser } from '@/lib/auth'
import { listIncidents } from '@/lib/store'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser()
  if (!user) redirect('/login')

  const activeIncidents = listIncidents().filter((incident) => incident.status !== 'RESOLVED').length

  return (
    <DashboardShell user={user} activeIncidents={activeIncidents}>
      {children}
    </DashboardShell>
  )
}
