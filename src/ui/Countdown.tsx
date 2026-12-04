import { useEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { useCalm } from '../a11y/useCalm'
import { TOTAL_RUN_DURATION_MS, formatCountdown } from '../engine/clock'

interface CountdownProps {
  elapsedMs: number
  mutedChrome?: boolean
}

const RADIUS = 15
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

export function Countdown({ elapsedMs, mutedChrome = false }: CountdownProps) {
  const { calm } = useCalm()
  const circleRef = useRef<SVGCircleElement | null>(null)
  const remainingMs = Math.max(0, TOTAL_RUN_DURATION_MS - elapsedMs)
  const progress = Math.max(0, Math.min(1, remainingMs / TOTAL_RUN_DURATION_MS))
  const targetOffset = CIRCUMFERENCE * (1 - progress)

  useEffect(() => {
    const circle = circleRef.current
    if (!circle) return
    if (calm) {
      gsap.killTweensOf(circle)
      circle.style.strokeDashoffset = String(targetOffset)
      return
    }
    gsap.to(circle, {
      strokeDashoffset: targetOffset,
      duration: 0.24,
      ease: 'none',
    })
  }, [targetOffset, calm])

  return (
    <div
      className={`flex items-center gap-2 rounded-lg border px-2.5 py-1 ${
        mutedChrome ? 'border-[#D5CEC0] bg-[#FAF6EE]/80 opacity-85' : 'border-[#CBD5E1] bg-white'
      }`}
      data-testid="countdown"
      aria-label={`Safe egress window remaining: ${formatCountdown(remainingMs)}`}
    >
      {!calm && (
        <svg width="34" height="34" viewBox="0 0 38 38" className="-rotate-90 shrink-0" aria-hidden="true">
          <circle
            cx="19"
            cy="19"
            r={RADIUS}
            fill="none"
            stroke="#E2E8F0"
            strokeWidth="3"
          />
          <circle
            ref={circleRef}
            cx="19"
            cy="19"
            r={RADIUS}
            fill="none"
            stroke="#4A6FA5"
            strokeWidth="3"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={targetOffset}
            strokeLinecap="round"
          />
        </svg>
      )}
      <div className="leading-tight">
        <div className="text-[10px] uppercase tracking-wider text-[#64748B] font-medium">
          Safe egress window
        </div>
        <div className="text-base font-semibold tabular-nums tracking-tight text-[#1F2933]">
          {formatCountdown(remainingMs)}
        </div>
      </div>
    </div>
  )
}
