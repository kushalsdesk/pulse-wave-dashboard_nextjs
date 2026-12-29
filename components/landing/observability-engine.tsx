'use client'

import { useEffect, useRef } from 'react'

type EngineMode = 'auto' | 'healthy' | 'blip' | 'outage'

interface EngineApi {
  setMode: (mode: EngineMode) => void
  togglePlay: () => void
}

const SVG_NS = 'http://www.w3.org/2000/svg'

const ENDPOINTS = [
  { id: 0, name: 'HTTP', route: '/web', x: 185, y: 118, baseMs: 28, traceId: 'trace-ep-0' },
  { id: 1, name: 'REST API', route: '/v2/health', x: 145, y: 200, baseMs: 41, traceId: 'trace-ep-1' },
  { id: 2, name: 'PING', route: 'edge.pw', x: 135, y: 288, baseMs: 14, traceId: 'trace-ep-2' },
  { id: 3, name: 'GRAPHQL', route: '/graphql', x: 168, y: 372, baseMs: 62, traceId: 'trace-ep-3' },
  { id: 4, name: 'TLS', route: 'cert:443', x: 245, y: 444, baseMs: 19, traceId: 'trace-ep-4' },
] as const

interface EndpointState {
  id: number
  name: string
  route: string
  baseMs: number
  el: SVGGElement
  topRect: SVGRectElement
  dot: SVGCircleElement
  msText: SVGTextElement
  traceEl: SVGPathElement
  flare: number
  flareColor: string
}

interface Packet {
  el: SVGCircleElement
  pathEl: SVGPathElement
  totalLen: number
  reverse: boolean
  progress: number
  speed: number
  onArrive: (() => void) | null
}

interface RadarRing {
  g: SVGGElement
  rect: SVGRectElement
  progress: number
}

function svgEl<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | number> = {},
): SVGElementTagNameMap[K] {
  const el = document.createElementNS(SVG_NS, tag)
  for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, String(value))
  return el
}

/**
 * The PulseWave isometric observability engine: five probed endpoints feed a
 * verification core that drives the latency, incident and webhook modules.
 * A 60fps rAF loop moves optical packets along the traces, runs an
 * auto-cycling healthy → blip → confirmed-outage story, and reacts to clicks
 * on any endpoint node or the scenario pills below the stage.
 */
export function ObservabilityEngine() {
  const rootRef = useRef<HTMLDivElement>(null)
  const apiRef = useRef<EngineApi | null>(null)

  useEffect(() => {
    const root = rootRef.current
    if (!root) return

    const q = <T extends Element>(selector: string) => root.querySelector(selector) as T

    // ── Layers built at runtime ────────────────────────────────────────
    const isoGrid = q<SVGGElement>('#isoGrid')
    const endpointsLayer = q<SVGGElement>('#endpointsLayer')
    const packetsLayer = q<SVGGElement>('#packetsLayer')
    const radarRingsLayer = q<SVGGElement>('#radarRingsLayer')
    isoGrid.replaceChildren()
    endpointsLayer.replaceChildren()
    packetsLayer.replaceChildren()
    radarRingsLayer.replaceChildren()

    // ── Static element references ──────────────────────────────────────
    const outTraces: [SVGPathElement, SVGPathElement, SVGPathElement] = [
      q<SVGPathElement>('#trace-out-0'),
      q<SVGPathElement>('#trace-out-1'),
      q<SVGPathElement>('#trace-out-2'),
    ]
    const modLatencyCard = q<SVGRectElement>('#mod-latency .mod-card')
    const modIncidentsCard = q<SVGRectElement>('#mod-incidents .mod-card')
    const modWebhooksCard = q<SVGRectElement>('#mod-webhooks .mod-card')
    const latencyReadout = q<SVGTextElement>('#latencyReadout')
    const sparklineStroke = q<SVGPathElement>('#sparklineStroke')
    const sparklineFill = q<SVGPathElement>('#sparklineFill')
    const incidentDot = q<SVGCircleElement>('#incidentDot')
    const incidentStatus = q<SVGTextElement>('#incidentStatus')
    const incidentSub = q<SVGTextElement>('#incidentSub')
    const webhookDot = q<SVGCircleElement>('#webhookDot')
    const webhookStatus = q<SVGTextElement>('#webhookStatus')
    const webhookSub = q<SVGTextElement>('#webhookSub')
    const webhookRing = q<SVGRectElement>('#webhookRing')
    const coreRimFlare = q<SVGRectElement>('#coreRimFlare')
    const coreGlowGold = q<SVGEllipseElement>('#coreGlowGold')
    const coreGlowAlert = q<SVGEllipseElement>('#coreGlowAlert')
    const coreHeartbeatPath = q<SVGPathElement>('#coreHeartbeatPath')
    const pip1 = q<SVGRectElement>('#pip1')
    const pip2 = q<SVGRectElement>('#pip2')
    const gateLabel = q<SVGTextElement>('#gateLabel')
    const storyPill = q<SVGGElement>('#storyPill')
    const storyPillBg = q<SVGRectElement>('#storyPillBg')
    const storyPillText = q<SVGTextElement>('#storyPillText')

    const stripStateDot = q<HTMLSpanElement>('#stripStateDot')
    const stripStateText = q<HTMLSpanElement>('#stripStateText')
    const stripChecksCount = q<HTMLSpanElement>('#stripChecksCount')
    const stripLastEvent = q<HTMLSpanElement>('#stripLastEvent')

    const playBtn = q<HTMLButtonElement>('#btnPlayPause')
    const iconPause = q<SVGElement>('#iconPause')
    const iconPlay = q<SVGElement>('#iconPlay')
    const playLabel = q<HTMLSpanElement>('#playPauseLabel')
    const modeButtons: Record<EngineMode, HTMLButtonElement> = {
      auto: q<HTMLButtonElement>('#btnAutoCycle'),
      healthy: q<HTMLButtonElement>('#btnHealthy'),
      blip: q<HTMLButtonElement>('#btnBlip'),
      outage: q<HTMLButtonElement>('#btnOutage'),
    }

    // ── 1. Isometric floor grid ────────────────────────────────────────
    const gridFragment = document.createDocumentFragment()
    const spacing = 46
    for (let i = -14; i <= 14; i++) {
      const x1 = 500 + i * spacing
      gridFragment.appendChild(svgEl('line', { x1: x1 - 520, y1: 270 - 300, x2: x1 + 520, y2: 270 + 300 }))
      gridFragment.appendChild(svgEl('line', { x1: x1 - 520, y1: 270 + 300, x2: x1 + 520, y2: 270 - 300 }))
    }
    isoGrid.appendChild(gridFragment)

    // ── 2. Engine state ────────────────────────────────────────────────
    let isPlaying = true
    let mode: EngineMode = 'auto'
    let checksPerMin = 124
    let coreFlare = 0
    let coreFlareColor = '#fde68a'
    let alertIntensity = 0
    let webhookRingProg = 0
    let storyPillTimer = 0
    let heartbeatPhase = 0

    const packets: Packet[] = []
    const radarRings: RadarRing[] = []
    const timers = new Set<number>()
    let scheduledTimers: number[] = []
    let autoPhase = 0
    let autoPhaseTimer = 0
    let healthySweepTimer = 0
    let nextEpIdx = 0

    let sparkData = [32, 35, 30, 38, 34, 29, 36, 33, 41, 35, 31, 34, 37, 32, 34]

    function later(fn: () => void, ms: number) {
      const id = window.setTimeout(() => {
        timers.delete(id)
        fn()
      }, ms)
      timers.add(id)
    }

    // ── 3. Endpoint nodes ──────────────────────────────────────────────
    const epState: EndpointState[] = ENDPOINTS.map((ep) => {
      const g = svgEl('g', { class: 'iso-endpoint', transform: `translate(${ep.x}, ${ep.y})` })
      g.appendChild(
        svgEl('rect', {
          x: -86,
          y: -32,
          width: 172,
          height: 64,
          rx: 13,
          fill: '#08080a',
          stroke: 'rgba(255,255,255,0.05)',
          transform: 'translate(0, 6)',
        }),
      )
      const topRect = svgEl('rect', {
        class: 'ep-top',
        x: -86,
        y: -32,
        width: 172,
        height: 64,
        rx: 13,
        fill: 'url(#obsidianGlass)',
        stroke: 'rgba(255,255,255,0.12)',
        'stroke-width': 1.25,
      })
      g.appendChild(topRect)
      const dot = svgEl('circle', { cx: -68, cy: -10, r: 4.2, fill: '#10b981' })
      g.appendChild(dot)

      const nameText = svgEl('text', {
        class: 'engine-mono',
        x: -56,
        y: -4.5,
        fill: '#f4f4f5',
        'font-size': 14.5,
        'font-weight': 600,
        'letter-spacing': 0.5,
      })
      nameText.textContent = ep.name
      g.appendChild(nameText)

      const msText = svgEl('text', {
        class: 'engine-mono',
        x: 72,
        y: -4.5,
        'text-anchor': 'end',
        fill: '#fde68a',
        'font-size': 13.5,
        'font-weight': 500,
      })
      msText.textContent = `${ep.baseMs}ms`
      g.appendChild(msText)

      const routeText = svgEl('text', {
        class: 'engine-mono',
        x: -66,
        y: 16,
        fill: '#71717a',
        'font-size': 12,
      })
      routeText.textContent = ep.route
      g.appendChild(routeText)

      g.addEventListener('click', () => dispatchProbe(ep.id, 'healthy', true))
      endpointsLayer.appendChild(g)

      return {
        id: ep.id,
        name: ep.name,
        route: ep.route,
        baseMs: ep.baseMs,
        el: g,
        topRect,
        dot,
        msText,
        traceEl: q<SVGPathElement>(`#${ep.traceId}`),
        flare: 0,
        flareColor: '#fbbf24',
      }
    })

    // ── 4. Sparkline & module renderers ────────────────────────────────
    function updateSparkline(newMs: number) {
      sparkData = [...sparkData, Math.max(12, Math.min(95, newMs))].slice(-16)
      const x0 = -70
      const width = 140
      const stepX = width / (sparkData.length - 1)
      let d = ''
      sparkData.forEach((val, i) => {
        const x = x0 + i * stepX
        const norm = Math.min(1, Math.log(val / 10) / Math.log(10))
        const y = 40 - norm * 48
        d += i === 0 ? `M ${x.toFixed(1)} ${y.toFixed(1)}` : ` L ${x.toFixed(1)} ${y.toFixed(1)}`
      })
      sparklineStroke.setAttribute('d', d)
      sparklineFill.setAttribute('d', `${d} L 70 40 L -70 40 Z`)
      latencyReadout.textContent = `${Math.round(newMs)}ms`
    }

    function setThresholdGate(level: 0 | 1 | 2) {
      if (level === 0) {
        pip1.setAttribute('fill', '#27272a')
        pip2.setAttribute('fill', '#27272a')
        gateLabel.textContent = 'VERIFY 0/2'
        gateLabel.setAttribute('fill', '#d4d4d8')
        stripStateText.textContent = 'NOMINAL'
        stripStateText.dataset.tone = 'nominal'
        stripStateDot.dataset.tone = 'nominal'
      } else if (level === 1) {
        pip1.setAttribute('fill', '#f59e0b')
        pip2.setAttribute('fill', '#27272a')
        gateLabel.textContent = 'SUSPECTED 1/2'
        gateLabel.setAttribute('fill', '#fbbf24')
        stripStateText.textContent = 'SUSPECTED (1/2)'
        stripStateText.dataset.tone = 'suspected'
        stripStateDot.dataset.tone = 'suspected'
      } else {
        pip1.setAttribute('fill', '#ef4444')
        pip2.setAttribute('fill', '#ef4444')
        gateLabel.textContent = 'CONFIRMED 2/2'
        gateLabel.setAttribute('fill', '#fca5a5')
        stripStateText.textContent = 'INCIDENT CONFIRMED'
        stripStateText.dataset.tone = 'confirmed'
        stripStateDot.dataset.tone = 'confirmed'
      }
    }

    function setIncidentsModule(state: 'nominal' | 'suspected' | 'confirmed') {
      if (state === 'nominal') {
        incidentDot.setAttribute('fill', '#3f3f46')
        incidentStatus.textContent = '0 OPEN'
        incidentStatus.setAttribute('fill', '#71717a')
        incidentSub.textContent = 'Threshold guard active'
        modIncidentsCard.setAttribute('stroke', 'rgba(255,255,255,0.12)')
      } else if (state === 'suspected') {
        incidentDot.setAttribute('fill', '#f59e0b')
        incidentStatus.textContent = 'SUSPECTED'
        incidentStatus.setAttribute('fill', '#fbbf24')
        incidentSub.textContent = '1/2 fail · holding alerts'
        modIncidentsCard.setAttribute('stroke', 'rgba(245,158,11,0.55)')
      } else {
        incidentDot.setAttribute('fill', '#ef4444')
        incidentStatus.textContent = '1 CONFIRMED'
        incidentStatus.setAttribute('fill', '#fca5a5')
        incidentSub.textContent = 'Incident #1042 opened'
        modIncidentsCard.setAttribute('stroke', 'rgba(239,68,68,0.65)')
      }
    }

    function setWebhooksModule(state: 'quiet' | 'routed' | 'recovered') {
      if (state === 'quiet') {
        webhookDot.setAttribute('fill', '#3f3f46')
        webhookStatus.textContent = 'QUIET · STANDBY'
        webhookStatus.setAttribute('fill', '#71717a')
        webhookSub.textContent = 'Zero false-alarm pages'
        modWebhooksCard.setAttribute('stroke', 'rgba(255,255,255,0.12)')
        webhookRing.setAttribute('opacity', '0')
      } else if (state === 'routed') {
        webhookDot.setAttribute('fill', '#ef4444')
        webhookStatus.textContent = 'POST · 200 SENT'
        webhookStatus.setAttribute('fill', '#fde68a')
        webhookSub.textContent = 'Incident #1042 routed'
        modWebhooksCard.setAttribute('stroke', 'rgba(239,68,68,0.7)')
        webhookRing.setAttribute('stroke', '#ef4444')
        webhookRingProg = 0.01
      } else {
        webhookDot.setAttribute('fill', '#10b981')
        webhookStatus.textContent = 'RESOLVED · 200'
        webhookStatus.setAttribute('fill', '#6ee7b7')
        webhookSub.textContent = 'Recovery notice sent'
        modWebhooksCard.setAttribute('stroke', 'rgba(16,185,129,0.6)')
        webhookRing.setAttribute('stroke', '#10b981')
        webhookRingProg = 0.01
      }
    }

    // ── 5. Optical packets, radar rings, story pill ────────────────────
    function emitRadarRing(color = '#f59e0b') {
      const g = svgEl('g', { transform: 'translate(500, 274) scale(1, 0.577) rotate(45)' })
      const rect = svgEl('rect', {
        x: -82,
        y: -82,
        width: 164,
        height: 164,
        rx: 22,
        fill: 'none',
        stroke: color,
        'stroke-width': 1.5,
        opacity: 0.55,
      })
      g.appendChild(rect)
      radarRingsLayer.appendChild(g)
      radarRings.push({ g, rect, progress: 0 })
    }

    function spawnPacket({
      pathEl,
      reverse = false,
      color = '#fde68a',
      speed = 1.6,
      onArrive = null,
    }: {
      pathEl: SVGPathElement
      reverse?: boolean
      color?: string
      speed?: number
      onArrive?: (() => void) | null
    }) {
      const totalLen = pathEl.getTotalLength()
      const startPt = pathEl.getPointAtLength(reverse ? totalLen : 0)
      const dot = svgEl('circle', {
        cx: startPt.x.toFixed(2),
        cy: startPt.y.toFixed(2),
        r: 3.8,
        fill: color,
        filter: 'url(#pulseBloom)',
      })
      packetsLayer.appendChild(dot)
      packets.push({ el: dot, pathEl, totalLen, reverse, progress: 0, speed, onArrive })
    }

    function showStoryPill(text: string, color = '#fde68a', border = 'rgba(245,158,11,0.55)') {
      storyPillText.textContent = text
      storyPillText.setAttribute('fill', color)
      storyPillBg.setAttribute('stroke', border)
      storyPillTimer = 3.6
    }

    // ── 6. Probe dispatch (healthy, blip, confirmed outage) ────────────
    function dispatchProbe(epIdx: number, outcome: 'healthy' | 'blip-fail' | 'outage-confirm', manual = false) {
      const ep = epState[epIdx]
      if (!ep) return

      spawnPacket({
        pathEl: ep.traceEl,
        reverse: false,
        color: '#fde68a',
        speed: manual ? 2.1 : 1.7,
        onArrive: () => {
          checksPerMin += 1
          stripChecksCount.textContent = String(checksPerMin)

          if (outcome === 'healthy') {
            const jitter = Math.round(ep.baseMs + (Math.random() * 10 - 4))
            ep.msText.textContent = `${jitter}ms`
            ep.dot.setAttribute('fill', '#10b981')
            ep.flare = 1.0
            ep.flareColor = '#10b981'
            stripLastEvent.textContent = `${ep.name} ${ep.route} → 200 OK · ${jitter}ms`

            spawnPacket({
              pathEl: ep.traceEl,
              reverse: true,
              color: '#34d399',
              speed: 1.8,
              onArrive: () => {
                coreFlare = 0.85
                coreFlareColor = '#fde68a'
                spawnPacket({
                  pathEl: outTraces[0],
                  reverse: false,
                  color: '#fbbf24',
                  speed: 2.0,
                  onArrive: () => {
                    updateSparkline(jitter)
                    modLatencyCard.setAttribute('stroke', 'rgba(251,191,36,0.55)')
                    later(() => modLatencyCard.setAttribute('stroke', 'rgba(255,255,255,0.12)'), 320)
                  },
                })
              },
            })
          } else if (outcome === 'blip-fail') {
            ep.msText.textContent = '503 ERR'
            ep.dot.setAttribute('fill', '#f59e0b')
            ep.flare = 1.0
            ep.flareColor = '#f59e0b'
            stripLastEvent.textContent = `${ep.name} ${ep.route} → 503 TIMEOUT (1/2)`

            spawnPacket({
              pathEl: ep.traceEl,
              reverse: true,
              color: '#f59e0b',
              speed: 1.9,
              onArrive: () => {
                coreFlare = 1.0
                coreFlareColor = '#f59e0b'
                setThresholdGate(1)
                setIncidentsModule('suspected')
                // Amber pulse to Incidents only — webhooks stay quiet on a single blip
                spawnPacket({ pathEl: outTraces[1], reverse: false, color: '#f59e0b', speed: 1.8 })
              },
            })
          } else {
            ep.msText.textContent = '504 ERR'
            ep.dot.setAttribute('fill', '#ef4444')
            ep.flare = 1.0
            ep.flareColor = '#ef4444'
            stripLastEvent.textContent = `${ep.name} ${ep.route} → 504 GATEWAY (2/2 CONFIRMED)`

            spawnPacket({
              pathEl: ep.traceEl,
              reverse: true,
              color: '#ef4444',
              speed: 2.0,
              onArrive: () => {
                coreFlare = 1.0
                coreFlareColor = '#ef4444'
                alertIntensity = 1.0
                setThresholdGate(2)
                emitRadarRing('#ef4444')

                spawnPacket({
                  pathEl: outTraces[1],
                  reverse: false,
                  color: '#ef4444',
                  speed: 1.9,
                  onArrive: () => setIncidentsModule('confirmed'),
                })
                spawnPacket({
                  pathEl: outTraces[2],
                  reverse: false,
                  color: '#f97316',
                  speed: 1.75,
                  onArrive: () => {
                    setWebhooksModule('routed')
                    showStoryPill('Incident #1042 routed', '#fecaca', 'rgba(239,68,68,0.65)')
                  },
                })
              },
            })
          }
        },
      })
    }

    // ── 7. Story scenarios & auto-cycle ────────────────────────────────
    function clearScenarioTimers() {
      scheduledTimers.forEach((id) => window.clearTimeout(id))
      scheduledTimers = []
    }

    function schedule(fn: () => void, ms: number) {
      const id = window.setTimeout(() => {
        if (isPlaying) fn()
      }, ms)
      scheduledTimers.push(id)
    }

    function resetAllVisuals() {
      alertIntensity = 0
      webhookRingProg = 0
      storyPillTimer = 0
      storyPill.setAttribute('opacity', '0')
      webhookRing.setAttribute('opacity', '0')
      coreGlowAlert.setAttribute('opacity', '0')
      coreGlowGold.setAttribute('opacity', '1')
      setThresholdGate(0)
      setIncidentsModule('nominal')
      setWebhooksModule('quiet')
      epState.forEach((ep) => {
        ep.dot.setAttribute('fill', '#10b981')
        ep.msText.textContent = `${ep.baseMs}ms`
        ep.flare = 0
        ep.topRect.setAttribute('stroke', 'rgba(255,255,255,0.12)')
      })
    }

    function runSingleBlipScenario(onDone?: () => void) {
      clearScenarioTimers()
      resetAllVisuals()
      dispatchProbe(1, 'blip-fail')
      schedule(() => dispatchProbe(1, 'healthy'), 1650)
      schedule(() => {
        setThresholdGate(0)
        setIncidentsModule('nominal')
        showStoryPill('Blip absorbed · No page sent', '#fde68a', 'rgba(245,158,11,0.55)')
      }, 2950)
      if (onDone) schedule(onDone, 5200)
    }

    function runConfirmedOutageScenario(onDone?: () => void) {
      clearScenarioTimers()
      resetAllVisuals()
      dispatchProbe(3, 'blip-fail')
      schedule(() => dispatchProbe(3, 'outage-confirm'), 1500)
      schedule(() => {
        dispatchProbe(3, 'healthy')
        schedule(() => {
          alertIntensity = 0
          setThresholdGate(0)
          setIncidentsModule('nominal')
          spawnPacket({
            pathEl: outTraces[2],
            reverse: false,
            color: '#10b981',
            speed: 1.9,
            onArrive: () => {
              setWebhooksModule('recovered')
              showStoryPill('Recovered · Incident resolved', '#6ee7b7', 'rgba(16,185,129,0.55)')
            },
          })
          schedule(() => setWebhooksModule('quiet'), 1800)
        }, 1150)
      }, 4300)
      if (onDone) schedule(onDone, 7800)
    }

    function triggerAutoPhase(phase: number) {
      autoPhase = phase
      autoPhaseTimer = 0
      if (phase === 0) resetAllVisuals()
      else if (phase === 1) runSingleBlipScenario()
      else runConfirmedOutageScenario()
    }

    // ── 8. Controls ────────────────────────────────────────────────────
    function setActivePill(next: EngineMode) {
      ;(Object.keys(modeButtons) as EngineMode[]).forEach((key) => {
        const btn = modeButtons[key]
        if (key === next) {
          btn.dataset.active = key === 'outage' ? 'danger' : 'true'
          btn.setAttribute('aria-pressed', 'true')
        } else {
          delete btn.dataset.active
          btn.setAttribute('aria-pressed', 'false')
        }
      })
    }

    function setPlaying(next: boolean) {
      isPlaying = next
      iconPause.classList.toggle('hidden', !next)
      iconPlay.classList.toggle('hidden', next)
      playLabel.textContent = next ? 'Pause' : 'Play'
      playBtn.setAttribute('aria-pressed', String(next))
    }

    function applyMode(next: EngineMode) {
      mode = next
      clearScenarioTimers()
      if (next === 'auto') {
        setActivePill('auto')
        triggerAutoPhase(0)
      } else if (next === 'healthy') {
        setActivePill('healthy')
        resetAllVisuals()
      } else if (next === 'blip') {
        setActivePill('blip')
        runSingleBlipScenario()
      } else {
        setActivePill('outage')
        runConfirmedOutageScenario()
      }
    }

    apiRef.current = {
      setMode: applyMode,
      togglePlay: () => setPlaying(!isPlaying),
    }

    // ── 9. Main 60fps loop (delta-time clamped) ────────────────────────
    let rafId = 0
    let lastTime = performance.now()

    function animate(now: number) {
      const dt = Math.min((now - lastTime) / 1000, 0.05)
      lastTime = now

      if (isPlaying) {
        // Heartbeat ECG waveform gliding across the core
        heartbeatPhase += dt * 1.45
        let waveD = ''
        const waveWidth = 132
        const samples = 48
        for (let i = 0; i <= samples; i++) {
          const t = i / samples
          const x = 500 - waveWidth / 2 + t * waveWidth
          const local = (t + heartbeatPhase) % 1
          let amp = 0
          if (local > 0.36 && local < 0.42) amp = -8 * Math.sin(((local - 0.36) / 0.06) * Math.PI)
          else if (local >= 0.42 && local < 0.48) amp = -28 * Math.sin(((local - 0.42) / 0.06) * Math.PI)
          else if (local >= 0.48 && local < 0.54) amp = 18 * Math.sin(((local - 0.48) / 0.06) * Math.PI)
          else if (local >= 0.54 && local < 0.62) amp = -7 * Math.sin(((local - 0.54) / 0.08) * Math.PI)
          const env = Math.sin(t * Math.PI)
          const y = 274 + amp * env
          waveD += i === 0 ? `M ${x.toFixed(1)} ${y.toFixed(1)}` : ` L ${x.toFixed(1)} ${y.toFixed(1)}`
        }
        coreHeartbeatPath.setAttribute('d', waveD)
        coreHeartbeatPath.setAttribute('stroke', alertIntensity > 0.3 ? '#fca5a5' : '#fde68a')

        // Rhythmic healthy fleet probing
        if (mode === 'healthy' || (mode === 'auto' && autoPhase === 0)) {
          healthySweepTimer += dt
          if (healthySweepTimer >= 0.95) {
            healthySweepTimer = 0
            dispatchProbe(nextEpIdx, 'healthy')
            if (nextEpIdx === 0) emitRadarRing('#f59e0b')
            nextEpIdx = (nextEpIdx + 1) % ENDPOINTS.length
          }
        }

        // Auto-cycle: healthy → blip → confirmed outage
        if (mode === 'auto') {
          autoPhaseTimer += dt
          if (autoPhase === 0 && autoPhaseTimer >= 7.0) triggerAutoPhase(1)
          else if (autoPhase === 1 && autoPhaseTimer >= 5.5) triggerAutoPhase(2)
          else if (autoPhase === 2 && autoPhaseTimer >= 8.2) triggerAutoPhase(0)
        }

        // Optical packets
        for (let i = packets.length - 1; i >= 0; i--) {
          const p = packets[i]
          p.progress += dt * p.speed
          if (p.progress >= 1) {
            p.el.remove()
            packets.splice(i, 1)
            if (p.onArrive) p.onArrive()
            continue
          }
          const dist = (p.reverse ? 1 - p.progress : p.progress) * p.totalLen
          const pt = p.pathEl.getPointAtLength(dist)
          p.el.setAttribute('cx', pt.x.toFixed(2))
          p.el.setAttribute('cy', pt.y.toFixed(2))
        }

        // Expanding radar rings
        for (let i = radarRings.length - 1; i >= 0; i--) {
          const r = radarRings[i]
          r.progress += dt * 0.55
          if (r.progress >= 1) {
            r.g.remove()
            radarRings.splice(i, 1)
            continue
          }
          const s = 1 + r.progress * 0.9
          r.g.setAttribute(
            'transform',
            `translate(500, 274) scale(${s.toFixed(3)}, ${(0.577 * s).toFixed(3)}) rotate(45)`,
          )
          r.rect.setAttribute('opacity', ((1 - r.progress) * 0.45).toFixed(3))
        }

        // Core + endpoint flares
        if (coreFlare > 0) coreFlare = Math.max(0, coreFlare - dt * 2.1)
        coreRimFlare.setAttribute('stroke', coreFlareColor)
        coreRimFlare.setAttribute('opacity', (0.14 + coreFlare * 0.86).toFixed(3))
        coreGlowAlert.setAttribute('opacity', alertIntensity.toFixed(3))
        coreGlowGold.setAttribute('opacity', (1 - alertIntensity * 0.65).toFixed(3))

        epState.forEach((ep) => {
          if (ep.flare > 0) {
            ep.flare = Math.max(0, ep.flare - dt * 2.4)
            ep.topRect.setAttribute('stroke', ep.flare > 0.05 ? ep.flareColor : 'rgba(255,255,255,0.12)')
          }
        })

        // Webhook dispatch ring
        if (webhookRingProg > 0) {
          webhookRingProg += dt * 1.1
          if (webhookRingProg >= 1) {
            webhookRingProg = 0
            webhookRing.setAttribute('opacity', '0')
          } else {
            const pad = webhookRingProg * 22
            webhookRing.setAttribute('x', (-86 - pad).toFixed(1))
            webhookRing.setAttribute('y', (-42 - pad * 0.6).toFixed(1))
            webhookRing.setAttribute('width', (172 + pad * 2).toFixed(1))
            webhookRing.setAttribute('height', (84 + pad * 1.2).toFixed(1))
            webhookRing.setAttribute('opacity', ((1 - webhookRingProg) * 0.8).toFixed(3))
          }
        }

        // Story pill fade
        if (storyPillTimer > 0) {
          storyPillTimer = Math.max(0, storyPillTimer - dt)
          const op = storyPillTimer > 0.5 ? 1 : storyPillTimer / 0.5
          storyPill.setAttribute('opacity', op.toFixed(3))
        }
      }

      rafId = window.requestAnimationFrame(animate)
    }

    // ── 10. Initial paint ──────────────────────────────────────────────
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    setActivePill('auto')
    setPlaying(!reduceMotion)
    updateSparkline(34)
    resetAllVisuals()
    if (reduceMotion) {
      coreHeartbeatPath.setAttribute('d', 'M 434 274 Q 458 264 478 274 T 520 274 T 566 274')
    } else {
      emitRadarRing('#f59e0b')
      dispatchProbe(1, 'healthy')
    }
    lastTime = performance.now()
    rafId = window.requestAnimationFrame(animate)

    return () => {
      window.cancelAnimationFrame(rafId)
      clearScenarioTimers()
      timers.forEach((id) => window.clearTimeout(id))
      timers.clear()
      apiRef.current = null
      packets.forEach((p) => p.el.remove())
      radarRings.forEach((r) => r.g.remove())
      packets.length = 0
      radarRings.length = 0
      isoGrid.replaceChildren()
      endpointsLayer.replaceChildren()
      packetsLayer.replaceChildren()
      radarRingsLayer.replaceChildren()
    }
    // Engine owns its DOM imperatively; it initialises once per mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div ref={rootRef} className="relative w-full min-w-0 select-none">
      <svg
        id="pwEngineSvg"
            viewBox="0 0 1000 540"
            className="block h-auto w-full overflow-visible"
            role="img"
            aria-label="PulseWave isometric observability engine: five probed endpoints feed a verification core that drives latency, incident and webhook modules"
          >
            <defs>
              <radialGradient id="gridFade" cx="50%" cy="50%" r="48%">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
                <stop offset="68%" stopColor="#ffffff" stopOpacity="0.35" />
                <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
              </radialGradient>
              <mask id="gridMask">
                <rect x="0" y="0" width="1000" height="540" fill="url(#gridFade)" />
              </mask>

              <radialGradient id="coreUnderglow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.48" />
                <stop offset="45%" stopColor="#b45309" stopOpacity="0.18" />
                <stop offset="100%" stopColor="#09090b" stopOpacity="0" />
              </radialGradient>

              <radialGradient id="coreAlertGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#ef4444" stopOpacity="0.52" />
                <stop offset="50%" stopColor="#f59e0b" stopOpacity="0.18" />
                <stop offset="100%" stopColor="#09090b" stopOpacity="0" />
              </radialGradient>

              <linearGradient id="obsidianGlass" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#1b1b23" />
                <stop offset="55%" stopColor="#121217" />
                <stop offset="100%" stopColor="#0c0c10" />
              </linearGradient>

              <linearGradient id="goldRimGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#fde68a" />
                <stop offset="45%" stopColor="#f59e0b" />
                <stop offset="100%" stopColor="#78350f" />
              </linearGradient>

              <filter id="grainGlow" x="-20%" y="-20%" width="140%" height="140%">
                <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" result="noise" />
                <feColorMatrix
                  type="matrix"
                  values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0.08 0"
                  in="noise"
                  result="softNoise"
                />
                <feComposite operator="in" in="softNoise" in2="SourceGraphic" result="clippedNoise" />
                <feBlend mode="overlay" in="clippedNoise" in2="SourceGraphic" />
              </filter>

              <filter id="pulseBloom" x="-80%" y="-80%" width="260%" height="260%">
                <feGaussianBlur stdDeviation="3.2" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>

              <filter id="softBloom" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation="5.5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* 1. Subtle isometric floor grid */}
            <g id="isoGrid" mask="url(#gridMask)" stroke="rgba(255,255,255,0.055)" strokeWidth="1" />

            {/* 2. Volumetric underglow beneath the verification core */}
            <ellipse
              id="coreGlowGold"
              cx="500"
              cy="296"
              rx="195"
              ry="96"
              fill="url(#coreUnderglow)"
              filter="url(#grainGlow)"
            />
            <ellipse id="coreGlowAlert" cx="500" cy="296" rx="195" ry="96" fill="url(#coreAlertGlow)" opacity="0" />

            {/* 3. Optical PCB bus traces */}
            <g id="opticalTraces" fill="none" strokeLinecap="round" strokeLinejoin="round">
              <path id="trace-ep-0" d="M 432 232 L 320 168 L 245 124" stroke="rgba(255,255,255,0.09)" strokeWidth="1.4" />
              <path id="trace-ep-1" d="M 412 254 L 275 254 L 210 216" stroke="rgba(255,255,255,0.09)" strokeWidth="1.4" />
              <path id="trace-ep-2" d="M 402 276 L 265 276 L 205 288" stroke="rgba(255,255,255,0.09)" strokeWidth="1.4" />
              <path id="trace-ep-3" d="M 418 298 L 305 362 L 235 362" stroke="rgba(255,255,255,0.09)" strokeWidth="1.4" />
              <path id="trace-ep-4" d="M 455 322 L 352 382 L 298 424" stroke="rgba(255,255,255,0.09)" strokeWidth="1.4" />
              <path id="trace-out-0" d="M 568 232 L 668 174 L 732 174" stroke="rgba(255,255,255,0.09)" strokeWidth="1.4" />
              <path id="trace-out-1" d="M 596 276 L 690 276 L 748 276" stroke="rgba(255,255,255,0.09)" strokeWidth="1.4" />
              <path id="trace-out-2" d="M 555 318 L 650 374 L 716 392" stroke="rgba(255,255,255,0.09)" strokeWidth="1.4" />
            </g>

            {/* 4. Expanding radar rings */}
            <g id="radarRingsLayer" />

            {/* 5. Active optical packets */}
            <g id="packetsLayer" />

            {/* 6. Five interactive probed infrastructure layers */}
            <g id="endpointsLayer" />

            {/* 7. Centre piece: 3D isometric verification core */}
            <g id="verificationCore">
              <g transform="translate(500, 294) scale(1, 0.577) rotate(45)">
                <rect
                  x="-82"
                  y="-82"
                  width="164"
                  height="164"
                  rx="22"
                  fill="#070709"
                  stroke="rgba(180, 83, 9, 0.55)"
                  strokeWidth="1.5"
                />
              </g>
              <g transform="translate(500, 284) scale(1, 0.577) rotate(45)">
                <rect
                  x="-82"
                  y="-82"
                  width="164"
                  height="164"
                  rx="22"
                  fill="#101014"
                  stroke="rgba(245, 158, 11, 0.45)"
                  strokeWidth="1.3"
                />
              </g>
              <g transform="translate(500, 274) scale(1, 0.577) rotate(45)">
                <rect
                  id="coreRimFlare"
                  x="-83"
                  y="-83"
                  width="166"
                  height="166"
                  rx="22"
                  fill="none"
                  stroke="#fde68a"
                  strokeWidth="4"
                  opacity="0.14"
                  filter="url(#softBloom)"
                />
                <rect
                  id="coreTopSurface"
                  x="-82"
                  y="-82"
                  width="164"
                  height="164"
                  rx="22"
                  fill="url(#obsidianGlass)"
                  stroke="url(#goldRimGrad)"
                  strokeWidth="2"
                />
                <rect
                  x="-73"
                  y="-73"
                  width="146"
                  height="146"
                  rx="16"
                  fill="none"
                  stroke="rgba(255,255,255,0.08)"
                  strokeWidth="1"
                />
                <line x1="-54" y1="0" x2="54" y2="0" stroke="rgba(245,158,11,0.12)" strokeWidth="1" />
                <line x1="0" y1="-54" x2="0" y2="54" stroke="rgba(245,158,11,0.12)" strokeWidth="1" />
                <circle
                  cx="0"
                  cy="0"
                  r="42"
                  fill="rgba(245,158,11,0.04)"
                  stroke="rgba(253,230,138,0.22)"
                  strokeWidth="1"
                  strokeDasharray="3 4"
                />
              </g>

              <g filter="url(#pulseBloom)">
                <path
                  id="coreHeartbeatPath"
                  d=""
                  fill="none"
                  stroke="#fde68a"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>

              <g id="thresholdHud" transform="translate(500, 360)">
                <rect
                  x="-96"
                  y="-17"
                  width="192"
                  height="34"
                  rx="10"
                  fill="#111116"
                  stroke="rgba(255,255,255,0.13)"
                  strokeWidth="1.3"
                />
                <rect
                  id="pip1"
                  x="-82"
                  y="-6"
                  width="12"
                  height="12"
                  rx="3"
                  fill="#27272a"
                  stroke="rgba(255,255,255,0.16)"
                  strokeWidth="1"
                />
                <rect
                  id="pip2"
                  x="-65"
                  y="-6"
                  width="12"
                  height="12"
                  rx="3"
                  fill="#27272a"
                  stroke="rgba(255,255,255,0.16)"
                  strokeWidth="1"
                />
                <text
                  id="gateLabel"
                  className="engine-mono"
                  x="-45"
                  y="5"
                  fill="#d4d4d8"
                  fontSize="15"
                  fontWeight="600"
                  letterSpacing="0.5"
                >
                  VERIFY 0/2
                </text>
              </g>
            </g>

            {/* 8. Downstream observability modules */}
            <g id="mod-latency" transform="translate(822, 160)">
              <rect
                x="-86"
                y="-52"
                width="172"
                height="104"
                rx="14"
                fill="#0a0a0d"
                stroke="rgba(255,255,255,0.06)"
                transform="translate(0, 6)"
              />
              <rect
                className="mod-card"
                x="-86"
                y="-52"
                width="172"
                height="104"
                rx="14"
                fill="url(#obsidianGlass)"
                stroke="rgba(255,255,255,0.12)"
                strokeWidth="1.3"
              />
              <text
                className="engine-mono"
                x="-70"
                y="-30"
                fill="#a1a1aa"
                fontSize="12.5"
                fontWeight="600"
                letterSpacing="0.3"
              >
                P95 LATENCY
              </text>
              <text
                id="latencyReadout"
                className="engine-mono"
                x="70"
                y="-30"
                textAnchor="end"
                fill="#fde68a"
                fontSize="14"
                fontWeight="600"
              >
                34ms
              </text>
              <line x1="-70" y1="40" x2="70" y2="40" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
              <line
                x1="-70"
                y1="6"
                x2="70"
                y2="6"
                stroke="rgba(255,255,255,0.04)"
                strokeWidth="1"
                strokeDasharray="2 3"
              />
              <path id="sparklineFill" d="" fill="rgba(245, 158, 11, 0.14)" />
              <path
                id="sparklineStroke"
                d=""
                fill="none"
                stroke="#fbbf24"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>

            <g id="mod-incidents" transform="translate(840, 276)">
              <rect
                x="-86"
                y="-42"
                width="172"
                height="84"
                rx="14"
                fill="#0a0a0d"
                stroke="rgba(255,255,255,0.06)"
                transform="translate(0, 6)"
              />
              <rect
                className="mod-card"
                x="-86"
                y="-42"
                width="172"
                height="84"
                rx="14"
                fill="url(#obsidianGlass)"
                stroke="rgba(255,255,255,0.12)"
                strokeWidth="1.3"
              />
              <text
                className="engine-mono"
                x="-70"
                y="-21"
                fill="#a1a1aa"
                fontSize="13"
                fontWeight="600"
                letterSpacing="0.6"
              >
                INCIDENTS
              </text>
              <circle id="incidentDot" cx="66" cy="-25" r="4.5" fill="#3f3f46" />
              <text
                id="incidentStatus"
                className="engine-mono"
                x="-70"
                y="11"
                fill="#71717a"
                fontSize="17"
                fontWeight="600"
              >
                0 OPEN
              </text>
              <text id="incidentSub" className="engine-sans" x="-70" y="30" fill="#52525b" fontSize="12.5">
                Threshold guard active
              </text>
            </g>

            <g id="mod-webhooks" transform="translate(804, 396)">
              <rect
                id="webhookRing"
                x="-86"
                y="-42"
                width="172"
                height="84"
                rx="14"
                fill="none"
                stroke="#ef4444"
                strokeWidth="2"
                opacity="0"
              />
              <rect
                x="-86"
                y="-42"
                width="172"
                height="84"
                rx="14"
                fill="#0a0a0d"
                stroke="rgba(255,255,255,0.06)"
                transform="translate(0, 6)"
              />
              <rect
                className="mod-card"
                x="-86"
                y="-42"
                width="172"
                height="84"
                rx="14"
                fill="url(#obsidianGlass)"
                stroke="rgba(255,255,255,0.12)"
                strokeWidth="1.3"
              />
              <text
                className="engine-mono"
                x="-70"
                y="-21"
                fill="#a1a1aa"
                fontSize="13"
                fontWeight="600"
                letterSpacing="0.6"
              >
                WEBHOOKS
              </text>
              <circle id="webhookDot" cx="66" cy="-25" r="4.5" fill="#3f3f46" />
              <text
                id="webhookStatus"
                className="engine-mono"
                x="-70"
                y="11"
                fill="#71717a"
                fontSize="14"
                fontWeight="600"
              >
                QUIET · STANDBY
              </text>
              <text id="webhookSub" className="engine-sans" x="-70" y="30" fill="#52525b" fontSize="12.5">
                Zero false-alarm pages
              </text>
            </g>

            {/* 9. Floating story annotation */}
            <g id="storyPill" transform="translate(590, 436)" opacity="0">
              <rect
                id="storyPillBg"
                x="-126"
                y="-17"
                width="252"
                height="34"
                rx="17"
                fill="#141419"
                stroke="rgba(245,158,11,0.55)"
                strokeWidth="1.3"
              />
              <text
                id="storyPillText"
                className="engine-mono"
                x="0"
                y="5"
                textAnchor="middle"
                fill="#fde68a"
                fontSize="14"
                fontWeight="500"
              >
                Blip absorbed · No page sent
              </text>
            </g>
      </svg>

      {/* Scenario controls */}
      <div className="border-t border-white/[0.1]">
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5">
            <div role="group" aria-label="Simulation scenario" className="flex flex-wrap items-center gap-1">
              <button
                type="button"
                id="btnAutoCycle"
                className="engine-pill"
                data-active="true"
                aria-pressed="true"
                onClick={() => apiRef.current?.setMode('auto')}
              >
                Auto cycle
              </button>
              <button
                type="button"
                id="btnHealthy"
                className="engine-pill"
                aria-pressed="false"
                onClick={() => apiRef.current?.setMode('healthy')}
              >
                Healthy fleet
              </button>
              <button
                type="button"
                id="btnBlip"
                className="engine-pill"
                aria-pressed="false"
                onClick={() => apiRef.current?.setMode('blip')}
              >
                Single blip 1/2
              </button>
              <button
                type="button"
                id="btnOutage"
                className="engine-pill"
                aria-pressed="false"
                onClick={() => apiRef.current?.setMode('outage')}
              >
                Outage 2/2
              </button>
            </div>
            <button
              type="button"
              id="btnPlayPause"
              aria-pressed="true"
              aria-label="Pause or resume the engine simulation"
              onClick={() => apiRef.current?.togglePlay()}
              className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-white/10 bg-white/[0.05] px-2.5 text-xs font-medium text-zinc-200 transition-colors hover:bg-white/[0.1]"
            >
              <svg id="iconPause" className="size-3.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <rect x="6" y="4" width="4" height="16" rx="1" />
                <rect x="14" y="4" width="4" height="16" rx="1" />
              </svg>
              <svg
                id="iconPlay"
                className="hidden size-3.5"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <polygon points="6,4 20,12 6,20" />
              </svg>
              <span id="playPauseLabel">Pause</span>
            </button>
          </div>

          {/* Live micro-telemetry strip */}
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 border-t border-white/[0.07] px-3 py-2 font-mono text-[11px] leading-4">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span className="inline-flex items-center gap-1.5">
                <span id="stripStateDot" className="engine-dot size-1.5 rounded-full" data-tone="nominal" />
                <span className="text-zinc-500">STATE</span>
                <span id="stripStateText" className="engine-state font-semibold" data-tone="nominal">
                  NOMINAL
                </span>
              </span>
              <span className="text-zinc-400">
                <span className="text-zinc-500">CHECKS/MIN </span>
                <span id="stripChecksCount" className="text-zinc-200">
                  124
                </span>
              </span>
              <span className="text-zinc-400">
                <span className="text-zinc-500">THRESHOLD </span>
                <span className="text-amber-300">2 FAILS</span>
              </span>
            </div>
            <div className="flex min-w-0 items-center gap-2 text-zinc-300">
              <span className="shrink-0 text-zinc-600">LAST</span>
              <span id="stripLastEvent" className="truncate">
                REST API /v2/health → 200 OK · 41ms
              </span>
            </div>
          </div>
        </div>

      <p className="mt-3 text-center font-mono text-[11px] leading-4 text-ink-subtle">
        Click any endpoint node — HTTP, REST API, PING, GraphQL or TLS — to dispatch a manual probe.
      </p>
    </div>
  )
}
