import { AlertCircleIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

export function FieldError({
  id,
  message,
  className,
}: {
  id?: string
  message?: string | null
  className?: string
}) {
  if (!message) return null
  return (
    <p id={id} role="alert" className={cn('flex items-start gap-1.5 text-xs leading-relaxed text-danger', className)}>
      <AlertCircleIcon className="mt-px size-3.5 shrink-0" aria-hidden="true" />
      <span>{message}</span>
    </p>
  )
}
