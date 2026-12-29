'use client'

import { useState } from 'react'
import { Loader2Icon, PauseIcon, PencilIcon, PlayIcon, Trash2Icon } from 'lucide-react'
import { DeleteMonitorDialog } from '@/components/monitors/delete-monitor-dialog'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useRunCheck, useTogglePause } from '@/hooks/use-monitor-commands'
import type { Monitor } from '@/lib/mock-data'
import { useUiStore } from '@/lib/stores/ui-store'

export function MonitorHeaderActions({ monitor }: { monitor: Monitor }) {
  const openEditMonitor = useUiStore((state) => state.openEditMonitor)
  const { run, pending: running } = useRunCheck()
  const { toggle, pending: toggling } = useTogglePause()
  const [confirmOpen, setConfirmOpen] = useState(false)
  const paused = monitor.status === 'PAUSED'

  return (
    <div className="flex shrink-0 items-center gap-2">
      <Button size="lg" className="h-9" onClick={() => run(monitor)} disabled={running || paused}>
        {running ? <Loader2Icon className="animate-spin" /> : <PlayIcon />}
        Run check now
      </Button>
      <Button variant="outline" size="lg" className="h-9" onClick={() => openEditMonitor(monitor)}>
        <PencilIcon />
        Edit
      </Button>
      <Button variant="outline" size="lg" className="h-9" onClick={() => toggle(monitor)} disabled={toggling}>
        {paused ? <PlayIcon /> : <PauseIcon />}
        {paused ? 'Resume' : 'Pause'}
      </Button>
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              variant="outline"
              size="icon-lg"
              aria-label={`Delete ${monitor.name}`}
              onClick={() => setConfirmOpen(true)}
              className="h-9 w-9 border-destructive/40 text-destructive hover:bg-danger/10 hover:text-destructive"
            />
          }
        >
          <Trash2Icon />
        </TooltipTrigger>
        <TooltipContent>Delete monitor</TooltipContent>
      </Tooltip>

      <DeleteMonitorDialog
        monitorId={monitor.id}
        monitorName={monitor.name}
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        redirectTo="/console/monitors"
      />
    </div>
  )
}
