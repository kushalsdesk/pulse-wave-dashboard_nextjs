import 'server-only'
import {
  buildSeedData,
  type AggregatePoint,
  type AlertChannel,
  type Check,
  type Incident,
  type Monitor,
  type MonitorStatus,
  type SeedData,
  type SeriesPoint,
  type User,
  type WorkspaceSettings,
} from './mock-data'
import type { AlertChannelInput, MonitorInput, SettingsInput } from './validation'
import { formatTime } from './format'

interface StoreState extends SeedData {
  previousStatus: Record<string, MonitorStatus>
}

const globalStore = globalThis as unknown as { __pulsewaveStore?: StoreState }

function getState(): StoreState {
  if (!globalStore.__pulsewaveStore) {
    globalStore.__pulsewaveStore = { ...buildSeedData(), previousStatus: {} }
  }
  return globalStore.__pulsewaveStore
}

const STATUS_PRIORITY: Record<MonitorStatus, number> = {
  CONFIRMED_DOWN: 0,
  SUSPECTED_DOWN: 1,
  UP: 2,
  PAUSED: 3,
}

function sortMonitors(monitors: Monitor[]): Monitor[] {
  return [...monitors].sort(
    (a, b) => STATUS_PRIORITY[a.status] - STATUS_PRIORITY[b.status] || a.name.localeCompare(b.name),
  )
}

export function listMonitors(): Monitor[] {
  return sortMonitors(getState().monitors)
}

export function listIncidents(): Incident[] {
  return [...getState().incidents].sort(
    (a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime(),
  )
}

export function getSettings(): WorkspaceSettings {
  return { ...getState().settings }
}

export interface OverviewKpis {
  total: number
  up: number
  activeOutages: number
  paused: number
  avgResponseMs: number | null
}

function getAggregateLatency(state: StoreState, now: number): AggregatePoint[] {
  const bucketMs = 30 * 60_000
  const bucketCount = 48
  const lastBucket = Math.floor(now / bucketMs) * bucketMs
  const start = lastBucket - (bucketCount - 1) * bucketMs
  const buckets: number[][] = Array.from({ length: bucketCount }, () => [])

  for (const check of state.checks) {
    const ts = new Date(check.checkedAt).getTime()
    if (ts < start) continue
    const index = Math.min(bucketCount - 1, Math.floor((ts - start) / bucketMs))
    buckets[index].push(check.responseTimeMs)
  }

  const points: AggregatePoint[] = []
  for (let index = 0; index < bucketCount; index += 1) {
    const values = buckets[index]
    if (values.length === 0) continue
    const sorted = [...values].sort((a, b) => a - b)
    const avgMs = values.reduce((sum, value) => sum + value, 0) / values.length
    const p95Index = Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))
    const t = new Date(start + index * bucketMs).toISOString()
    points.push({ t, label: formatTime(t), avgMs: Math.round(avgMs), p95Ms: Math.round(sorted[p95Index]) })
  }
  return points
}

export function getOverview() {
  const state = getState()
  const monitors = sortMonitors(state.monitors)
  const up = monitors.filter((monitor) => monitor.status === 'UP')
  const activeOutages = monitors.filter(
    (monitor) => monitor.status === 'CONFIRMED_DOWN' || monitor.status === 'SUSPECTED_DOWN',
  ).length
  const paused = monitors.filter((monitor) => monitor.status === 'PAUSED').length
  const monitored = up.filter((monitor) => monitor.responseTimeMs !== null)
  const avgResponseMs = monitored.length
    ? Math.round(monitored.reduce((sum, monitor) => sum + (monitor.responseTimeMs ?? 0), 0) / monitored.length)
    : null
  const now = Date.now()

  return {
    kpis: {
      total: monitors.length,
      up: up.length,
      activeOutages,
      paused,
      avgResponseMs,
    } satisfies OverviewKpis,
    series: getAggregateLatency(state, now),
    monitors,
    counts: {
      checks: state.checks.length,
      channels: state.channels.length,
      incidents: state.incidents.length,
    },
    nowIso: new Date(now).toISOString(),
  }
}

function toSeries(checks: Check[], maxPoints = 140): SeriesPoint[] {
  const map = (check: Check): SeriesPoint => ({
    t: check.checkedAt,
    ms: check.responseTimeMs,
    statusCode: check.statusCode,
    isUp: check.isUp,
  })
  if (checks.length <= maxPoints) return checks.map(map)
  const stride = Math.ceil(checks.length / maxPoints)
  const sampled: SeriesPoint[] = []
  for (let index = 0; index < checks.length; index += stride) sampled.push(map(checks[index]))
  const last = map(checks[checks.length - 1])
  if (sampled[sampled.length - 1]?.t !== last.t) sampled.push(last)
  return sampled
}

export function getMonitorDetail(id: string) {
  const state = getState()
  const monitor = state.monitors.find((item) => item.id === id)
  if (!monitor) return null

  const checks = state.checks
    .filter((check) => check.monitorId === id)
    .sort((a, b) => new Date(a.checkedAt).getTime() - new Date(b.checkedAt).getTime())

  const incidents = state.incidents
    .filter((incident) => incident.monitorId === id)
    .sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime())

  const channels = state.channels
    .filter((channel) => channel.monitorId === id)
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())

  const series = toSeries(checks)
  const windowMs =
    series.length > 1
      ? new Date(series[series.length - 1].t).getTime() - new Date(series[0].t).getTime()
      : 0

  return {
    monitor,
    checks: [...checks].reverse().slice(0, 60),
    incidents,
    channels,
    series,
    windowMs,
    nowIso: new Date().toISOString(),
  }
}

function slugId(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 8)}`
}

export function createMonitor(input: MonitorInput): Monitor {
  const state = getState()
  const now = Date.now()
  const monitor: Monitor = {
    id: slugId('mon'),
    name: input.name,
    url: input.url,
    type: input.type,
    intervalSec: input.intervalSec,
    status: 'UP',
    failureCount: 0,
    responseTimeMs: null,
    statusCode: null,
    lastCheckedAt: null,
    createdAt: new Date(now).toISOString(),
    uptimePct: 100,
  }
  state.monitors.push(monitor)
  recordCheck(monitor, now)
  return monitor
}

export function updateMonitor(id: string, input: MonitorInput): Monitor {
  const state = getState()
  const monitor = state.monitors.find((item) => item.id === id)
  if (!monitor) throw new Error('Monitor not found')
  monitor.name = input.name
  monitor.url = input.url
  monitor.type = input.type
  monitor.intervalSec = input.intervalSec
  for (const incident of state.incidents) {
    if (incident.monitorId === id) incident.monitorName = input.name
  }
  return monitor
}

export function deleteMonitor(id: string): void {
  const state = getState()
  if (!state.monitors.some((monitor) => monitor.id === id)) throw new Error('Monitor not found')
  state.monitors = state.monitors.filter((monitor) => monitor.id !== id)
  state.checks = state.checks.filter((check) => check.monitorId !== id)
  state.incidents = state.incidents.filter((incident) => incident.monitorId !== id)
  state.channels = state.channels.filter((channel) => channel.monitorId !== id)
  delete state.previousStatus[id]
}

export function setMonitorPaused(id: string, paused: boolean): Monitor {
  const state = getState()
  const monitor = state.monitors.find((item) => item.id === id)
  if (!monitor) throw new Error('Monitor not found')
  if (paused) {
    if (monitor.status !== 'PAUSED') state.previousStatus[id] = monitor.status
    monitor.status = 'PAUSED'
  } else if (monitor.status === 'PAUSED') {
    monitor.status = state.previousStatus[id] ?? 'UP'
    delete state.previousStatus[id]
  }
  return monitor
}

export function runMonitorCheck(id: string): Monitor {
  const state = getState()
  const monitor = state.monitors.find((item) => item.id === id)
  if (!monitor) throw new Error('Monitor not found')
  if (monitor.status === 'PAUSED') throw new Error('Resume this monitor before running a check')
  recordCheck(monitor, Date.now())
  return monitor
}

function recordCheck(monitor: Monitor, now: number): void {
  const state = getState()
  const settings = state.settings
  const recentUp = state.checks
    .filter((check) => check.monitorId === monitor.id && check.isUp)
    .slice(-24)
  const baseline = recentUp.length
    ? recentUp.reduce((sum, check) => sum + check.responseTimeMs, 0) / recentUp.length
    : monitor.type === 'PING'
      ? 45
      : monitor.type === 'API'
        ? 180
        : 240

  const failureOdds =
    monitor.status === 'CONFIRMED_DOWN' ? 0.7 : monitor.status === 'SUSPECTED_DOWN' ? 0.35 : 0.03
  const failed = Math.random() < failureOdds
  const timedOut = failed && Math.random() < 0.35
  const statusCode = failed ? (timedOut ? null : [500, 502, 503, 504][Math.floor(Math.random() * 4)]) : 200
  const responseTimeMs = failed
    ? Math.round(timedOut ? settings.timeoutMs : Math.min(12_000, baseline * 3.4 + Math.random() * 900))
    : Math.max(8, Math.round(baseline * (0.85 + Math.random() * 0.3)))

  const errorMessage = failed
    ? timedOut
      ? `fetch failed: ETIMEDOUT after ${settings.timeoutMs}ms`
      : `HTTP check failed with status ${statusCode}`
    : null

  const checkedAt = new Date(now).toISOString()
  state.checks.push({
    id: slugId('chk'),
    monitorId: monitor.id,
    checkedAt,
    isUp: !failed,
    statusCode,
    responseTimeMs,
    errorMessage,
  })

  const ownChecks = state.checks.filter((check) => check.monitorId === monitor.id)
  const upCount = ownChecks.filter((check) => check.isUp).length
  monitor.uptimePct = ownChecks.length ? Math.round((upCount / ownChecks.length) * 100_000) / 1000 : 100
  monitor.responseTimeMs = responseTimeMs
  monitor.statusCode = statusCode
  monitor.lastCheckedAt = checkedAt

  const ongoing = state.incidents.find(
    (incident) => incident.monitorId === monitor.id && incident.status !== 'RESOLVED',
  )

  if (failed) {
    const failureCount = (ongoing?.failureCount ?? 0) + 1
    const nextStatus: MonitorStatus =
      failureCount >= settings.failureThreshold ? 'CONFIRMED_DOWN' : 'SUSPECTED_DOWN'
    monitor.status = nextStatus
    monitor.failureCount = failureCount

    if (ongoing) {
      ongoing.failureCount = failureCount
      ongoing.status = nextStatus === 'CONFIRMED_DOWN' ? 'CONFIRMED_DOWN' : 'SUSPECTED_DOWN'
    } else {
      state.incidents.unshift({
        id: slugId('inc'),
        monitorId: monitor.id,
        monitorName: monitor.name,
        status: nextStatus === 'CONFIRMED_DOWN' ? 'CONFIRMED_DOWN' : 'SUSPECTED_DOWN',
        failureCount,
        rootCause: errorMessage ? `Live probe failed: ${errorMessage}` : 'Live probe failed without a status code',
        startedAt: checkedAt,
        resolvedAt: null,
        durationMs: null,
      })
    }
    return
  }

  monitor.status = 'UP'
  monitor.failureCount = 0
  if (ongoing) {
    ongoing.status = 'RESOLVED'
    ongoing.resolvedAt = checkedAt
    ongoing.durationMs = now - new Date(ongoing.startedAt).getTime()
  }
}

export function addAlertChannel(monitorId: string, input: AlertChannelInput): AlertChannel {
  const state = getState()
  if (!state.monitors.some((monitor) => monitor.id === monitorId)) throw new Error('Monitor not found')
  const duplicate = state.channels.some(
    (channel) =>
      channel.monitorId === monitorId &&
      channel.type === input.type &&
      channel.destination.toLowerCase() === input.destination.toLowerCase(),
  )
  if (duplicate) throw new Error('That channel is already routed for this monitor')
  const channel: AlertChannel = {
    id: slugId('ch'),
    monitorId,
    type: input.type,
    destination: input.destination,
    isActive: true,
    createdAt: new Date().toISOString(),
  }
  state.channels.push(channel)
  return channel
}

export function setChannelActive(id: string, isActive: boolean): AlertChannel {
  const state = getState()
  const channel = state.channels.find((item) => item.id === id)
  if (!channel) throw new Error('Alert channel not found')
  channel.isActive = isActive
  return channel
}

export function deleteAlertChannel(id: string): void {
  const state = getState()
  if (!state.channels.some((channel) => channel.id === id)) throw new Error('Alert channel not found')
  state.channels = state.channels.filter((channel) => channel.id !== id)
}

export function updateSettings(input: SettingsInput): WorkspaceSettings {
  const state = getState()
  state.settings = { ...input }
  return state.settings
}

export type { AlertChannel, Incident, Monitor, MonitorStatus, User, WorkspaceSettings }
