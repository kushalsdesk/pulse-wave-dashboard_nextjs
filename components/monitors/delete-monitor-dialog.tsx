'use client'

import { useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2Icon } from 'lucide-react'
import { toast } from 'sonner'
import { deleteMonitorAction } from '@/app/actions/monitors'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

interface DeleteMonitorDialogProps {
  monitorId: string
  monitorName: string
  open: boolean
  onOpenChange: (open: boolean) => void
  redirectTo?: string
}

export function DeleteMonitorDialog({
  monitorId,
  monitorName,
  open,
  onOpenChange,
  redirectTo,
}: DeleteMonitorDialogProps) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()

  function handleDelete() {
    startTransition(async () => {
      const result = await deleteMonitorAction(monitorId)
      if (!result.ok) {
        toast.error('Delete failed', { description: result.message })
        return
      }
      toast.success(`${monitorName} deleted`, { description: 'Its checks, incidents and alert routes were removed.' })
      onOpenChange(false)
      if (redirectTo) router.push(redirectTo)
    })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-[8px] sm:max-w-[420px]">
        <DialogHeader>
          <DialogTitle>Delete monitor</DialogTitle>
          <DialogDescription>
            <span className="font-medium text-foreground">{monitorName}</span> and its check history, incidents and
            alert channels will be removed. This cannot be undone.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={pending}>
            Cancel
          </Button>
          <Button variant="destructive" onClick={handleDelete} disabled={pending}>
            {pending && <Loader2Icon className="animate-spin" />}
            Delete monitor
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
