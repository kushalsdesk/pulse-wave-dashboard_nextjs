/**
 * Single source of truth for PulseWave's data shapes and the seeded demo
 * dataset. Swap these shapes for a REST API response and nothing else in the
 * UI needs to change.
 */

export const MONITOR_TYPES = ['HTTP', 'API', 'PING'] as const
export type MonitorType = (typeof MONITOR_TYPES)[number]

export const MONITOR_STATUSES = ['UP', 'SUSPECTED_DOWN', 'CONFIRMED_DOWN', 'PAUSED'] as const
export type MonitorStatus = (typeof MONITOR_STATUSES)[number]

export const INCIDENT_STATUSES = ['SUSPECTED_DOWN', 'CONFIRMED_DOWN', 'RESOLVED'] as const
export type IncidentStatus = (typeof INCIDENT_STATUSES)[number]

export const CHANNEL_TYPES = ['WEBHOOK', 'EMAIL'] as const
export type ChannelType = (typeof CHANNEL_TYPES)[number]

export interface Monitor {
  id: string
  name: string
  url: string
  type: MonitorType
  intervalSec: number
  status: MonitorStatus
  /** Consecutive failed checks for the active incident, if any. */
  failureCount: number
  responseTimeMs: number | null
  statusCode: number | null
  lastCheckedAt: string | null
  createdAt: string
  uptimePct: number
}

export interface Check {
  id: string
  monitorId: string
  checkedAt: string
  isUp: boolean
  statusCode: number | null
  responseTimeMs: number
  errorMessage: string | null
}

export interface Incident {
  id: string
  monitorId: string
  monitorName: string
  status: IncidentStatus
  failureCount: number
  rootCause: string
  startedAt: string
  resolvedAt: string | null
  durationMs: number | null
}

export interface AlertChannel {
  id: string
  monitorId: string
  type: ChannelType
  destination: string
  isActive: boolean
  createdAt: string
}

export interface User {
  id: string
  name: string
  email: string
  role: 'OWNER' | 'ADMIN' | 'MEMBER'
}

export interface WorkspaceSettings {
  defaultIntervalSec: number
  failureThreshold: number
  timeoutMs: number
  notifyEmail: boolean
  notifyOnRecovery: boolean
}

export interface AggregatePoint {
  t: string
  label: string
  avgMs: number
  p95Ms: number
}

export interface SeriesPoint {
  t: string
  ms: number
  statusCode: number | null
  isUp: boolean
}

export interface SeedData {
  nowIso: string
  monitors: Monitor[]
  checks: Check[]
  incidents: Incident[]
  channels: AlertChannel[]
  settings: WorkspaceSettings
}

interface IncidentSpec {
  /** Minutes before "now" the incident started. */
  startedAgoMin: number
  /** Minutes before "now" it resolved. Omit for an ongoing incident. */
  resolvedAgoMin?: number
  status: IncidentStatus
  rootCause: string
  errorMessage: string
  statusCode: number | null
}

interface MonitorSpec {
  id: string
  name: string
  url: string
  type: MonitorType
  intervalSec: number
  status: MonitorStatus
  baselineMs: number
  jitterMs: number
  /** Minutes of history kept, so paused monitors stop reporting. */
  historyMin: number
  incidents: IncidentSpec[]
  channels: { type: ChannelType; destination: string; isActive: boolean }[]
}

const MONITOR_SPECS: MonitorSpec[] = [
  {
    id: 'pulsewave-api',
    name: 'PulseWave API',
    url: 'https://api.pulsewave.dev/v2/health',
    type: 'API',
    intervalSec: 30,
    status: 'UP',
    baselineMs: 128,
    jitterMs: 26,
    historyMin: 1440,
    incidents: [
      {
        startedAgoMin: 840,
        resolvedAgoMin: 806,
        status: 'RESOLVED',
        rootCause: 'Rolling deploy left one replica without the health route',
        errorMessage: 'HTTP check failed with status 404',
        statusCode: 404,
      },
    ],
    channels: [
      { type: 'WEBHOOK', destination: 'https://hooks.slack.com/services/T0P4W/B0A7X/9f2c1d', isActive: true },
      { type: 'EMAIL', destination: 'oncall@pulsewave.dev', isActive: true },
    ],
  },
  {
    id: 'marketing-site',
    name: 'Marketing Site',
    url: 'https://pulsewave.dev',
    type: 'HTTP',
    intervalSec: 60,
    status: 'UP',
    baselineMs: 212,
    jitterMs: 42,
    historyMin: 1440,
    incidents: [],
    channels: [{ type: 'EMAIL', destination: 'web@pulsewave.dev', isActive: true }],
  },
  {
    id: 'auth-service',
    name: 'Auth Service',
    url: 'https://auth.pulsewave.dev/v1/session',
    type: 'API',
    intervalSec: 15,
    status: 'SUSPECTED_DOWN',
    baselineMs: 96,
    jitterMs: 18,
    historyMin: 1440,
    incidents: [
      {
        startedAgoMin: 3,
        status: 'SUSPECTED_DOWN',
        rootCause: 'p95 latency crossed the 1.5s threshold after a cache flush',
        errorMessage: 'HTTP check failed with status 503',
        statusCode: 503,
      },
      {
        startedAgoMin: 560,
        resolvedAgoMin: 548,
        status: 'RESOLVED',
        rootCause: 'Session store failover — connection pool exhausted',
        errorMessage: 'fetch failed: ETIMEDOUT',
        statusCode: null,
      },
    ],
    channels: [
      { type: 'WEBHOOK', destination: 'https://hooks.slack.com/services/T0P4W/B0A9S/4b81e0', isActive: true },
      { type: 'EMAIL', destination: 'identity@pulsewave.dev', isActive: false },
    ],
  },
  {
    id: 'checkout-flow',
    name: 'Checkout Flow',
    url: 'https://shop.pulsewave.dev/checkout',
    type: 'HTTP',
    intervalSec: 60,
    status: 'CONFIRMED_DOWN',
    baselineMs: 340,
    jitterMs: 58,
    historyMin: 1440,
    incidents: [
      {
        startedAgoMin: 13,
        status: 'CONFIRMED_DOWN',
        rootCause: 'Upstream payment gateway returned 504 after the 5s timeout',
        errorMessage: 'HTTP check failed with status 504',
        statusCode: 504,
      },
      {
        startedAgoMin: 430,
        resolvedAgoMin: 401,
        status: 'RESOLVED',
        rootCause: 'TLS certificate renewal missed for shop.pulsewave.dev',
        errorMessage: 'TLS handshake failed: certificate has expired',
        statusCode: null,
      },
    ],
    channels: [
      { type: 'WEBHOOK', destination: 'https://hooks.slack.com/services/T0P4W/B0C1K/7ac3f2', isActive: true },
      { type: 'WEBHOOK', destination: 'https://ops.pulsewave.dev/hooks/pagerduty', isActive: true },
      { type: 'EMAIL', destination: 'payments@pulsewave.dev', isActive: true },
    ],
  },
  {
    id: 'status-page-cdn',
    name: 'Status Page CDN',
    url: 'https://status.pulsewave.dev',
    type: 'HTTP',
    intervalSec: 300,
    status: 'UP',
    baselineMs: 58,
    jitterMs: 12,
    historyMin: 1440,
    incidents: [],
    channels: [{ type: 'EMAIL', destination: 'reliability@pulsewave.dev', isActive: true }],
  },
  {
    id: 'graphql-gateway',
    name: 'GraphQL Gateway',
    url: 'https://graph.pulsewave.dev/graphql',
    type: 'API',
    intervalSec: 30,
    status: 'UP',
    baselineMs: 342,
    jitterMs: 64,
    historyMin: 1440,
    incidents: [
      {
        startedAgoMin: 75,
        resolvedAgoMin: 61,
        status: 'RESOLVED',
        rootCause: 'Bad schema release returned 502 from the gateway tier',
        errorMessage: 'HTTP check failed with status 502',
        statusCode: 502,
      },
      {
        startedAgoMin: 610,
        resolvedAgoMin: 590,
        status: 'RESOLVED',
        rootCause: 'Resolver fan-out saturated the database connection pool',
        errorMessage: 'HTTP check failed with status 500',
        statusCode: 500,
      },
    ],
    channels: [{ type: 'WEBHOOK', destination: 'https://hooks.slack.com/services/T0P4W/B0G7L/2d90ab', isActive: true }],
  },
  {
    id: 'edge-worker',
    name: 'Edge Worker',
    url: 'https://edge.pulsewave.dev/ping',
    type: 'PING',
    intervalSec: 300,
    status: 'PAUSED',
    baselineMs: 41,
    jitterMs: 9,
    historyMin: 160,
    incidents: [],
    channels: [],
  },
  {
    id: 'billing-webhooks',
    name: 'Billing Webhooks',
    url: 'https://billing.pulsewave.dev/hooks/stripe',
    type: 'API',
    intervalSec: 60,
    status: 'UP',
    baselineMs: 176,
    jitterMs: 34,
    historyMin: 1440,
    incidents: [
      {
        startedAgoMin: 1290,
        resolvedAgoMin: 1274,
        status: 'RESOLVED',
        rootCause: 'DNS lookup for the webhook host failed during resolver rotation',
        errorMessage: 'DNS lookup failed: ENOTFOUND',
        statusCode: null,
      },
    ],
    channels: [{ type: 'EMAIL', destination: 'finance@pulsewave.dev', isActive: true }],
  },
  {
    id: 'docs-portal',
    name: 'Docs Portal',
    url: 'https://docs.pulsewave.dev',
    type: 'HTTP',
    intervalSec: 300,
    status: 'UP',
    baselineMs: 96,
    jitterMs: 20,
    historyMin: 1440,
    incidents: [],
    channels: [],
  },
]

function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function hashKey(key: string): number {
  let hash = 2166136261
  for (let i = 0; i < key.length; i += 1) {
    hash ^= key.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

const MAX_CHECKS_PER_MONITOR = 6000

export function buildSeedData(now: number = Date.now()): SeedData {
  const monitors: Monitor[] = []
  const checks: Check[] = []
  const incidents: Incident[] = []
  const channels: AlertChannel[] = []

  for (const spec of MONITOR_SPECS) {
    const random = mulberry32(hashKey(spec.id))
    const createdAt = new Date(now - 1000 * 60 * 60 * 24 * 46).toISOString()
    const stepMs = spec.intervalSec * 1000
    const windowStart = Math.max(now - spec.historyMin * 60_000, now - (MAX_CHECKS_PER_MONITOR - 1) * stepMs)

    const specIncidents = spec.incidents
      .map((incident) => {
        const startedAt = now - incident.startedAgoMin * 60_000
        const resolvedAt = incident.resolvedAgoMin !== undefined ? now - incident.resolvedAgoMin * 60_000 : null
        return { ...incident, startedAt, resolvedAt }
      })
      .sort((a, b) => a.startedAt - b.startedAt)

    let checkIndex = 0
    for (let t = windowStart; t <= now; t += stepMs) {
      const ts = Math.round(t - ((t - windowStart) % 1000))
      if (ts > now) break

      const active = specIncidents.find(
        (incident) => ts >= incident.startedAt && (incident.resolvedAt === null || ts < incident.resolvedAt),
      )

      const noise = (random() - 0.5) * 2 * spec.jitterMs
      const drift = Math.sin((ts - windowStart) / (1000 * 60 * 37)) * spec.jitterMs * 0.6

      if (active) {
        const isFinalFailure =
          active.status === 'SUSPECTED_DOWN' && active.resolvedAt === null
            ? ts >= now - stepMs * (spec.type === 'API' ? 2 : 1)
            : true
        const failing = isFinalFailure
        const failLatency = spec.baselineMs * (active.statusCode === 504 ? 14 : 3.2) + random() * 900
        checks.push({
          id: `${spec.id}-c${checkIndex}`,
          monitorId: spec.id,
          checkedAt: new Date(ts).toISOString(),
          isUp: !failing,
          statusCode: failing ? active.statusCode : 200,
          responseTimeMs: Math.round(failing ? Math.min(failLatency, 12_000) : spec.baselineMs + noise),
          errorMessage: failing ? active.errorMessage : null,
        })
      } else {
        checks.push({
          id: `${spec.id}-c${checkIndex}`,
          monitorId: spec.id,
          checkedAt: new Date(ts).toISOString(),
          isUp: true,
          statusCode: 200,
          responseTimeMs: Math.max(8, Math.round(spec.baselineMs + noise + drift)),
          errorMessage: null,
        })
      }
      checkIndex += 1
    }

    const ownChecks = checks.filter((check) => check.monitorId === spec.id)
    const latest = ownChecks[ownChecks.length - 1]
    const upCount = ownChecks.filter((check) => check.isUp).length
    const uptimePct = ownChecks.length ? (upCount / ownChecks.length) * 100 : 100

    for (const [index, incident] of specIncidents.entries()) {
      const failedChecks = ownChecks.filter(
        (check) =>
          !check.isUp &&
          new Date(check.checkedAt).getTime() >= incident.startedAt &&
          (incident.resolvedAt === null || new Date(check.checkedAt).getTime() < incident.resolvedAt),
      )
      incidents.push({
        id: `${spec.id}-i${index}`,
        monitorId: spec.id,
        monitorName: spec.name,
        status: incident.status,
        failureCount: failedChecks.length,
        rootCause: incident.rootCause,
        startedAt: new Date(incident.startedAt).toISOString(),
        resolvedAt: incident.resolvedAt ? new Date(incident.resolvedAt).toISOString() : null,
        durationMs: incident.resolvedAt ? incident.resolvedAt - incident.startedAt : null,
      })
    }

    for (const [index, channel] of spec.channels.entries()) {
      channels.push({
        id: `${spec.id}-ch${index}`,
        monitorId: spec.id,
        type: channel.type,
        destination: channel.destination,
        isActive: channel.isActive,
        createdAt: new Date(now - 1000 * 60 * 60 * 24 * (12 + index * 3)).toISOString(),
      })
    }

    const ongoingIncident = incidents.find(
      (incident) => incident.monitorId === spec.id && incident.status !== 'RESOLVED',
    )

    monitors.push({
      id: spec.id,
      name: spec.name,
      url: spec.url,
      type: spec.type,
      intervalSec: spec.intervalSec,
      status: spec.status,
      failureCount: ongoingIncident?.failureCount ?? 0,
      responseTimeMs: spec.status === 'PAUSED' ? null : (latest?.responseTimeMs ?? null),
      statusCode: spec.status === 'PAUSED' ? null : (latest?.statusCode ?? null),
      lastCheckedAt: spec.status === 'PAUSED' ? null : (latest?.checkedAt ?? null),
      createdAt,
      uptimePct: Math.round(uptimePct * 1000) / 1000,
    })
  }

  return {
    nowIso: new Date(now).toISOString(),
    monitors,
    checks,
    incidents: incidents.sort(
      (a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime(),
    ),
    channels,
    settings: {
      defaultIntervalSec: 60,
      failureThreshold: 3,
      timeoutMs: 10_000,
      notifyEmail: true,
      notifyOnRecovery: true,
    },
  }
}

export const DEMO_ACCOUNT = {
  name: 'Alex Morgan',
  email: 'demo@pulsewave.dev',
  password: 'pulsewave123',
  role: 'OWNER' as const,
}
