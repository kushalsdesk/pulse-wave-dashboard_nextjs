'use client'

import { useEffect, useId, useRef, useState } from 'react'
import Link from 'next/link'
import { CheckIcon, CopyIcon } from 'lucide-react'
import { formatNumber } from '@/lib/format'

interface CtaBannerProps {
  facts: { monitors: number; checks: number; openIncidents: number }
}

const DOCKER_CMD = 'docker compose up -d pulsewave'

export function CtaBanner({ facts }: CtaBannerProps) {
  const grainId = useId()
  const waveGradId = useId()
  const bannerRef = useRef<HTMLDivElement>(null)
  const beamsRef = useRef<HTMLDivElement>(null)

  const [trackedChecks, setTrackedChecks] = useState(facts.checks)
  const [copied, setCopied] = useState(false)

  const healthyCount = Math.max(0, facts.monitors - facts.openIncidents)

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (mq.matches) return
    const id = setInterval(() => {
      setTrackedChecks((prev) => prev + Math.floor(Math.random() * 2) + 1)
    }, 2800)
    return () => clearInterval(id)
  }, [])

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const banner = bannerRef.current
    const beams = beamsRef.current
    if (!banner || !beams) return
    const rect = banner.getBoundingClientRect()
    const nx = (e.clientX - rect.left) / rect.width - 0.5
    const ny = (e.clientY - rect.top) / rect.height - 0.5
    beams.style.setProperty('--px', `${(-nx * 26).toFixed(1)}px`)
    beams.style.setProperty('--py', `${(-ny * 14).toFixed(1)}px`)
  }

  const handleMouseLeave = () => {
    const beams = beamsRef.current
    if (!beams) return
    beams.style.setProperty('--px', '0px')
    beams.style.setProperty('--py', '0px')
  }

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(DOCKER_CMD)
    } catch {
      const ta = document.createElement('textarea')
      ta.value = DOCKER_CMD
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.select()
      try {
        document.execCommand('copy')
      } catch {
        // ignore clipboard fallback failures
      }
      document.body.removeChild(ta)
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  return (
    <div className="px-4 py-8 sm:px-8 sm:py-11">
      <div
        ref={bannerRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        className="pw-cta-banner"
      >
        <div className="pw-cta-base" aria-hidden="true" />

        <div ref={beamsRef} className="pw-cta-beams" aria-hidden="true">
          <div className="pw-beam" />
          <div className="pw-beam" />
          <div className="pw-beam" />
          <div className="pw-beam" />
          <div className="pw-beam" />
          <div className="pw-beam" />
          <div className="pw-beam" />
        </div>

        <div className="pw-cta-hotspot" aria-hidden="true" />

        <svg className="pw-cta-wave" viewBox="0 0 1200 80" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id={waveGradId} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#fef08a" stopOpacity="0" />
              <stop offset="35%" stopColor="#fef08a" stopOpacity="0.7" />
              <stop offset="50%" stopColor="#ffffff" stopOpacity="1" />
              <stop offset="65%" stopColor="#fef08a" stopOpacity="0.7" />
              <stop offset="100%" stopColor="#fef08a" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path
            d="M0,58 Q300,66 490,56 L535,56 L552,22 L572,70 L592,42 L608,56 L660,56 Q900,66 1200,58"
            fill="none"
            stroke={`url(#${waveGradId})`}
            strokeWidth="1.6"
          />
        </svg>

        <svg className="pw-cta-grain" preserveAspectRatio="none" aria-hidden="true">
          <filter id={grainId}>
            <feTurbulence type="fractalNoise" baseFrequency="0.82" numOctaves="3" stitchTiles="stitch" />
            <feColorMatrix type="saturate" values="0" />
          </filter>
          <rect width="100%" height="100%" filter={`url(#${grainId})`} />
        </svg>

        <div className="relative z-10 mx-auto flex max-w-[640px] flex-col items-center">
          <div className="mb-[22px] inline-flex items-center gap-2 rounded-full border border-[#fef08a]/[0.28] bg-[#0c0802]/[0.52] px-3.5 py-1.5 font-mono text-[11px] font-medium tracking-[0.06em] text-[#fef3c7] backdrop-blur-sm">
            <span className="pw-pulse-dot emerald" aria-hidden="true" />
            <span>
              DEMO WORKSPACE LIVE · {healthyCount}/{facts.monitors} HEALTHY
            </span>
          </div>

          <h2 className="font-display text-[clamp(32px,5vw,48px)] leading-[1.08] font-bold tracking-[-0.035em] text-balance text-white drop-shadow-[0_2px_24px_rgba(0,0,0,0.35)]">
            Start watching with PulseWave
          </h2>

          <p className="mt-3.5 mb-7 max-w-[540px] text-[16px] leading-[1.6] text-[#fef9c3]/[0.92]">
            The demo workspace is already running: {facts.monitors} monitors,{' '}
            <span className="tabular font-mono font-semibold text-white">
              {formatNumber(trackedChecks)}
            </span>{' '}
            tracked checks and {facts.openIncidents} open incidents are waiting in the console.
          </p>

          <Link
            href="/console"
            className="group inline-flex items-center gap-2 rounded-[12px] border border-white/90 bg-white px-[26px] py-[13px] text-[15px] font-semibold text-[#09090b] shadow-[0_14px_34px_-8px_rgba(0,0,0,0.45)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#fffbeb] hover:shadow-[0_20px_42px_-10px_rgba(0,0,0,0.55)]"
          >
            <span>Open the Console</span>
            <span aria-hidden="true" className="inline-block transition-transform duration-200 group-hover:translate-x-1">
              →
            </span>
          </Link>

          <button
            type="button"
            onClick={handleCopy}
            title="Copy Docker Compose command"
            className="mt-[18px] inline-flex cursor-pointer items-center gap-2.5 rounded-[9px] border border-[#fef08a]/[0.24] bg-[#0c0802]/[0.54] px-3.5 py-[7px] font-mono text-[12px] text-[#fef3c7]/[0.92] backdrop-blur-sm transition-colors hover:border-[#fef08a]/[0.55] hover:bg-[#0c0802]/[0.72]"
          >
            <span>$ {DOCKER_CMD}</span>
            <span className="inline-flex items-center opacity-85">
              {copied ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#34d399]">
                  <CheckIcon className="size-3.5" aria-hidden="true" />
                  Copied!
                </span>
              ) : (
                <CopyIcon className="size-3.5" aria-hidden="true" />
              )}
            </span>
          </button>
        </div>
      </div>
    </div>
  )
}
