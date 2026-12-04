import type { ReactNode } from 'react'
import { MotionPanel } from '../a11y/Motion'
import type { ScenarioId } from '../engine/hidden'
import { useSimStore } from '../engine/store'
import { CalmToggle } from './CalmToggle'
import { DepthCard } from './DepthCard'

interface IntroProps {
  backdrop?: ReactNode
  assetsReady?: boolean
}

/**
 * Intro screen with full-bleed 3D backdrop behind 3D-depth glass panel (Section 8.2, R2, Section 17).
 * Dismissing the content note enters the 15,000 ms silence immediately without an extra Start button.
 */
export function Intro({ backdrop, assetsReady = true }: IntroProps) {
  const scenarioId = useSimStore((s) => s.scenarioId)
  const startRun = useSimStore((s) => s.startRun)
  const setCreditsOpen = useSimStore((s) => s.setCreditsOpen)

  const launch = (id: ScenarioId) => {
    startRun(id)
  }

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#DCE5F0] text-[#1F2933]">
      {/* Full-bleed 3D city backdrop */}
      <div className="absolute inset-0">{backdrop}</div>
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#1F2933]/10 via-transparent to-[#1F2933]/20" />

      <div className="relative z-10 h-full w-full flex flex-col justify-between p-6">
        {/* Top bar */}
        <div className="flex items-center justify-between">
          <span
            className="inline-flex items-center gap-2 rounded-full border border-[#4A6FA5]/35 bg-[#F6F1E7]/90 px-3 py-1 text-xs font-semibold tracking-wider text-[#4A6FA5] uppercase backdrop-blur-md shadow-xs"
            data-testid="training-chip"
          >
            <span className="h-2 w-2 rounded-full bg-[#3E8E63]" aria-hidden="true" />
            TRAINING SIMULATION
          </span>
          <div className="flex items-center gap-2">
            <CalmToggle />
            <button
              type="button"
              onClick={() => setCreditsOpen(true)}
              className="rounded-full border border-[#CBD5E1] bg-[#F6F1E7]/90 px-3 py-1 text-xs font-medium text-[#1F2933] hover:bg-white backdrop-blur-md shadow-xs cursor-pointer"
            >
              Credits
            </button>
          </div>
        </div>

        {/* Center 3D depth glass panel with one-time content note (Section 17 verbatim) */}
        <div className="mx-auto w-full max-w-xl">
          <DepthCard maxTiltDeg={3}>
            <MotionPanel className="rounded-2xl border border-white/80 bg-[#F6F1E7]/88 p-7 shadow-[0_24px_60px_-15px_rgba(31,41,51,0.28)] ring-1 ring-[#1F2933]/5 backdrop-blur-xl">
              <div className="text-xs font-semibold uppercase tracking-wider text-[#4A6FA5] mb-1">
                SafeSpace Workplace · Floor 4
              </div>
              <h1 className="font-serif-report text-3xl font-semibold tracking-tight text-[#1F2933] mb-3">
                The Quiet Floor
              </h1>

              <div className="rounded-xl border border-[#D5CEC0] bg-white/90 p-4 text-sm leading-relaxed text-[#334155] shadow-2xs mb-5">
                <p className="font-medium text-[#1F2933] mb-1">Content Note</p>
                <p>
                  This is a training simulation about decision-making in emergencies. It contains no
                  graphic content. You can exit at any time.
                </p>
              </div>

              <div className="space-y-2.5 mb-5">
                <div className="text-xs font-medium text-[#475569]">Select scenario</div>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => launch('fire')}
                    data-testid="start-fire"
                    className={`rounded-xl border p-3 text-left transition-all cursor-pointer shadow-2xs ${
                      scenarioId === 'fire'
                        ? 'border-[#4A6FA5] bg-[#4A6FA5] text-white shadow-sm'
                        : 'border-[#CBD5E1] bg-white/95 text-[#1F2933] hover:border-[#4A6FA5] hover:-translate-y-0.5'
                    }`}
                  >
                    <div className="text-sm font-semibold">Floor 4 — Fire</div>
                    <div className={`text-xs mt-0.5 ${scenarioId === 'fire' ? 'text-white/85' : 'text-[#475569]'}`}>
                      Primary scenario · 04:00 window
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => launch('earthquake')}
                    data-testid="start-earthquake"
                    className="rounded-xl border border-[#CBD5E1] bg-white/95 p-3 text-left text-[#1F2933] hover:border-[#4A6FA5] hover:bg-white hover:-translate-y-0.5 transition-all shadow-2xs cursor-pointer"
                  >
                    <div className="text-sm font-semibold">Floor 4 — Tremor</div>
                    <div className="text-xs mt-0.5 text-[#475569]">
                      Earthquake scenario · 04:00 window
                    </div>
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 pt-1">
                <span className="text-xs text-[#475569]">
                  {assetsReady
                    ? '3D environment ready · Dismissing this note begins Floor 4'
                    : 'Preparing Floor 4 3D environment…'}
                </span>
                <button
                  type="button"
                  onClick={() => launch('fire')}
                  data-testid="continue-sim"
                  className="rounded-lg bg-[#1F2933] px-4 py-2 text-xs font-semibold text-[#F6F1E7] shadow-sm hover:bg-[#334155] hover:-translate-y-0.5 transition-all cursor-pointer"
                >
                  Continue to Floor 4
                </button>
              </div>
            </MotionPanel>
          </DepthCard>
        </div>

        {/* Footer */}
        <footer className="text-center text-xs text-[#1F2933] bg-[#F6F1E7]/85 backdrop-blur-md rounded-full px-4 py-1.5 mx-auto border border-white/75 shadow-xs">
          TRAINING SIMULATION · Pure client-side · No network requests or tracking
        </footer>
      </div>
    </div>
  )
}
