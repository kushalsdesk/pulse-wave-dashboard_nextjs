'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  EllipsisVerticalIcon,
  ExternalLinkIcon,
  PauseIcon,
  PencilIcon,
  PlayIcon,
  Trash2Icon,
} from 'lucide-react'
import { DeleteMonitorDialog } from '@/components/monitors/delete-monitor-dialog'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useRunCheck, useTogglePause } from '@/hooks/use-monitor-commands'
import type { Monitor } from '@/lib/mock-data'
import { useUiStore } from '@/lib/stores/ui-store'

export function MonitorRowActions({ monitor }: { monitor: Monitor }) {
  const router = useRouter()
  const openEditMonitor = useUiStore((state) => state.openEditMonitor)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const { run, pending: running } = useRunCheck()
  const { toggle, pending: toggling } = useTogglePause()
  const paused = monitor.status === 'PAUSED'

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Actions for ${monitor.name}`}
              className="text-muted-foreground hover:text-foreground data-popup-open:bg-muted"
            />
          }
        >
          <EllipsisVerticalIcon />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-44">
          <DropdownMenuItem onClick={() => run(monitor)} disabled={running || paused}>
            <PlayIcon />
            {running ? 'Running check…' : 'Run check'}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => toggle(monitor)} disabled={toggling}>
            {paused ? <PlayIcon /> : <PauseIcon />}
            {paused ? 'Resume' : 'Pause'}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => router.push(`/console/monitors/${monitor.id}`)}>
            <ExternalLinkIcon />
            View details
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => openEditMonitor(monitor)}>
            <PencilIcon />
            Edit
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onClick={() => setConfirmOpen(true)}>
            <Trash2Icon />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <DeleteMonitorDialog
        monitorId={monitor.id}
        monitorName={monitor.name}
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
      />
    </>
  )
}
