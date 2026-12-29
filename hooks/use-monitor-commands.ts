'use client'

import { useTransition } from 'react'
import { toast } from 'sonner'
import { runCheckAction, setMonitorPausedAction } from '@/app/actions/monitors'
import { formatMs } from '@/lib/format'
import type { Monitor } from '@/lib/mock-data'

export function useRunCheck() {
  const [pending, startTransition] = useTransition()

  function run(monitor: Pick<Monitor, 'id' | 'name'>) {
    startTransition(async () => {
      const result = await runCheckAction(monitor.id)
      if (!result.ok) {
        toast.error('Check could not run', { description: result.message })
        return
      }
      if (result.data?.isUp) {
        toast.success(`${monitor.name} responded`, {
          description: `${formatMs(result.data.responseTimeMs)} response time`,
        })
      } else {
        toast.warning(`${monitor.name} probe failed`, {
          description: result.data ? `No healthy response after ${formatMs(result.data.responseTimeMs)}` : undefined,
        })
      }
    })
  }

  return { run, pending }
}

export function useTogglePause() {
  const [pending, startTransition] = useTransition()

  function toggle(monitor: Pick<Monitor, 'id' | 'name' | 'status'>) {
    const nextPaused = monitor.status !== 'PAUSED'
    startTransition(async () => {
      const result = await setMonitorPausedAction(monitor.id, nextPaused)
      if (!result.ok) {
        toast.error('Could not update the monitor', { description: result.message })
        return
      }
      toast.success(nextPaused ? `${monitor.name} paused` : `${monitor.name} resumed`, {
        description: nextPaused ? 'Scheduled probes are on hold.' : 'Probes resume on the next scheduled tick.',
      })
    })
  }

  return { toggle, pending }
}
