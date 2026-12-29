'use client'

import { BellRingIcon, HistoryIcon, SirenIcon } from 'lucide-react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

interface MonitorTabsProps {
  checks: React.ReactNode
  checkCount: number
  incidents: React.ReactNode
  incidentCount: number
  channels: React.ReactNode
  channelCount: number
}

function Count({ value }: { value: number }) {
  return <span className="font-mono text-[11px] leading-4 text-ink-subtle tabular-nums">{value}</span>
}

function ActiveUnderline() {
  return (
    <span
      aria-hidden="true"
      className="tab-underline pointer-events-none absolute inset-x-3 bottom-0 h-[2px] bg-primary"
    />
  )
}

const TRIGGER_CLASS =
  'relative h-12 flex-none gap-2 rounded-none px-3 text-sm font-medium text-ink-muted hover:text-foreground data-active:bg-transparent! data-active:text-foreground dark:data-active:bg-transparent! dark:data-active:text-foreground after:hidden'

export function MonitorTabs({
  checks,
  checkCount,
  incidents,
  incidentCount,
  channels,
  channelCount,
}: MonitorTabsProps) {
  return (
    <Tabs defaultValue="checks" className="gap-0 overflow-hidden panel-card">
      <div className="border-b border-border px-4 sm:px-6">
        <TabsList variant="line" className="h-auto w-full justify-start gap-3 rounded-none bg-transparent p-0 sm:w-auto">
          <TabsTrigger value="checks" className={TRIGGER_CLASS}>
            <HistoryIcon aria-hidden="true" />
            Checks history
            <Count value={checkCount} />
            <ActiveUnderline />
          </TabsTrigger>
          <TabsTrigger value="incidents" className={TRIGGER_CLASS}>
            <SirenIcon aria-hidden="true" />
            Incidents
            <Count value={incidentCount} />
            <ActiveUnderline />
          </TabsTrigger>
          <TabsTrigger value="channels" className={TRIGGER_CLASS}>
            <BellRingIcon aria-hidden="true" />
            Alert channels
            <Count value={channelCount} />
            <ActiveUnderline />
          </TabsTrigger>
        </TabsList>
      </div>
      <TabsContent value="checks">{checks}</TabsContent>
      <TabsContent value="incidents">{incidents}</TabsContent>
      <TabsContent value="channels">{channels}</TabsContent>
    </Tabs>
  )
}
