import Link from 'next/link'
import { PulseWordmark } from '@/components/brand/logo'
import { Button } from '@/components/ui/button'

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 px-6 text-center">
      <PulseWordmark />
      <div>
        <p className="font-mono text-[11px] tracking-[0.16em] text-muted-foreground uppercase">404 · route not found</p>
        <h1 className="mt-3 font-display text-[32px] leading-[40px] font-semibold tracking-[-0.02em] text-balance">This probe does not exist</h1>
        <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
          The monitor or page you were looking for may have been renamed or deleted.
        </p>
      </div>
      <Button nativeButton={false} render={<Link href="/console" />}>Back to overview</Button>
    </main>
  )
}
