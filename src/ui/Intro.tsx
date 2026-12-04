import type { ReactNode } from 'react'
import { MotionPanel } from '../a11y/Motion'
import type { ScenarioId } from '../engine/hidden'
import { useSimStore } from '../engine/store'
import { CalmToggle } from './CalmToggle'

interface IntroProps {
  backdrop?: ReactNode
  assetsReady?: boolean
}

/**
 * Intro screen with full-bleed 3D backdrop behind glass panel (Section 8.2, R2, Section 17).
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
    <div className="relative h-screen w-screen overflow-hidden bg-[#E5DEC9] text-[#1F2933]">
      {/* Full-bleed 3D backdrop */}
      <div className="absolute inset-0">{backdrop}</div>

      <div className="relative z-10 h-full w-full flex flex-col justify-between p-6">
        {/* Top bar */}
        <div className="flex items-center justify-between">
          <span
            className="inline-flex items-center gap-2 rounded-full border border-[#4A6FA5]/35 bg-[#F6F1E7]/90 px-3 py-1 text-xs font-semibold tracking-wider text-[#4A6FA5] uppercase backdrop-blur-sm"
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
              className="rounded-full border border-[#CBD5E1] bg-[#F6F1E7]/90 px-3 py-1 text-xs font-medium text-[#1F2933] hover:bg-white cursor-pointer"
            >
              Credits
            </button>
          </div>
        </div>

        {/* Center glass panel with one-time content note (Section 17 verbatim) */}
        <div className="mx-auto w-full max-w-xl">
          <MotionPanel className="rounded-2xl border border-white/70 bg-[#F6F1E7]/92 p-7 shadow-lg backdrop-blur-md">
            <div className="text-xs font-semibold uppercase tracking-wider text-[#4A6FA5] mb-1">
              SafeSpace Workplace · Floor 4
            </div>
            <h1 className="font-serif-report text-3xl font-semibold tracking-tight text-[#1F2933] mb-3">
              The Quiet Floor
            </h1>

            <div className="rounded-xl border border-[#D5CEC0] bg-white/85 p-4 text-sm leading-relaxed text-[#334155] mb-5">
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
                  className={`rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                    scenarioId === 'fire'
                      ? 'border-[#4A6FA5] bg-[#4A6FA5] text-white'
                      : 'border-[#CBD5E1] bg-white text-[#1F2933] hover:border-[#4A6FA5]'
                  }`}
                >
                  <div className="text-sm font-semibold">Floor 4 — Fire</div>
                  <div className={`text-xs mt-0.5 ${scenarioId === 'fire' ? 'text-white/85' : 'text-[#64748B]'}`}>
                    Primary scenario · 04:00 window
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => launch('earthquake')}
                  data-testid="start-earthquake"
                  className="rounded-xl border border-[#CBD5E1] bg-white p-3 text-left text-[#1F2933] hover:border-[#4A6FA5] hover:bg-[#F8FAFC] transition-colors cursor-pointer"
                >
                  <div className="text-sm font-semibold">Floor 4 — Tremor</div>
                  <div className="text-xs mt-0.5 text-[#64748B]">
                    Earthquake scenario · 04:00 window
                  </div>
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 pt-1">
              <span className="text-xs text-[#64748B]">
                {assetsReady
                  ? 'Environment ready · Dismissing this note begins Floor 4'
                  : 'Preparing Floor 4 exterior view…'}
              </span>
              <button
                type="button"
                onClick={() => launch('fire')}
                data-testid="continue-sim"
                className="rounded-lg bg-[#1F2933] px-4 py-2 text-xs font-semibold text-[#F6F1E7] hover:bg-[#334155] cursor-pointer"
              >
                Continue to Floor 4
              </button>
            </div>
          </MotionPanel>
        </div>

        {/* Footer */}
        <footer className="text-center text-xs text-[#334155] bg-[#F6F1E7]/80 backdrop-blur-sm rounded-full px-4 py-1.5 mx-auto border border-white/60">
          TRAINING SIMULATION · Pure client-side · No network requests or tracking
        </footer>
      </div>
    </div>
  )
}
