import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { motion } from 'motion/react'
import { Motion, MotionPanel } from '../a11y/Motion'
import { useCalm } from '../a11y/useCalm'
import BlurText from '../components/reactbits/BlurText'
import { buildPlatformBriefing } from '../engine/introBriefing'
import type { ScenarioId } from '../engine/hidden'
import { useSimStore } from '../engine/store'
import { VrmBriefingStage } from '../scene3d/VrmDemonstrator'
import { CalmToggle } from './CalmToggle'
import { DepthCard } from './DepthCard'

interface IntroProps {
  backdrop?: ReactNode
  assetsReady?: boolean
}

/**
 * Intro platform briefing with full-bleed 3D city backdrop, live VRM humanoid demonstration,
 * and dynamic non-hardcoded walkthrough stages (Section 8.2, R2, Section 17).
 */
export function Intro({ backdrop, assetsReady = true }: IntroProps) {
  const { calm } = useCalm()
  const storeScenario = useSimStore((s) => s.scenarioId)
  const startRun = useSimStore((s) => s.startRun)
  const setCreditsOpen = useSimStore((s) => s.setCreditsOpen)

  const [selectedScenario, setSelectedScenario] = useState<ScenarioId>(storeScenario)
  const [stageIndex, setStageIndex] = useState(0)
  const [autoAdvance, setAutoAdvance] = useState(true)

  const briefing = useMemo(
    () => buildPlatformBriefing(selectedScenario),
    [selectedScenario],
  )
  const activeStage = briefing.stages[stageIndex % briefing.stages.length]

  useEffect(() => {
    if (calm || !autoAdvance) return
    const timer = setInterval(() => {
      setStageIndex((prev) => (prev + 1) % briefing.stages.length)
    }, 4800)
    return () => clearInterval(timer)
  }, [calm, autoAdvance, briefing.stages.length])

  const selectStage = (idx: number) => {
    setAutoAdvance(false)
    setStageIndex(idx)
  }

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#DCE5F0] text-[#1F2933] flex flex-col">
      {/* Full-bleed 3D city backdrop */}
      <div className="absolute inset-0">{backdrop}</div>
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#1F2933]/12 via-transparent to-[#1F2933]/25" />

      <div className="relative z-10 flex-1 min-h-0 flex flex-col justify-between p-4 lg:p-6 gap-3">
        {/* Top bar */}
        <header className="flex items-center justify-between gap-2 shrink-0">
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
        </header>

        {/* Center 3D VRM Demonstrator + Dynamic Platform Walkthrough */}
        <div className="mx-auto w-full max-w-5xl flex-1 min-h-0 flex items-center justify-center">
          <DepthCard maxTiltDeg={2} className="w-full max-h-full min-w-0">
            <MotionPanel className="w-full max-h-[calc(100vh-130px)] overflow-y-auto overflow-x-hidden rounded-2xl border border-white/80 bg-[#F6F1E7]/90 shadow-[0_24px_60px_-15px_rgba(31,41,51,0.3)] ring-1 ring-[#1F2933]/5 backdrop-blur-xl grid md:grid-cols-12">
              {/* Left 5 cols: Live 3D VRM Humanoid Demonstrator */}
              <div className="md:col-span-5 min-w-0 relative min-h-[250px] md:min-h-[430px] border-b md:border-b-0 md:border-r border-[#D5CEC0]/80 bg-gradient-to-b from-[#E5EDF7]/90 to-[#EFE8DA]/90 flex flex-col justify-between p-4">
                <div className="flex items-center justify-between gap-2 z-10">
                  <span className="rounded-full border border-[#4A6FA5]/30 bg-white/85 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#4A6FA5]">
                    3D Human Demonstration
                  </span>
                  <span className="text-[11px] font-medium text-[#475569]">
                    {activeStage.metricLabel}
                  </span>
                </div>

                <div className="flex-1 min-h-[200px] relative">
                  <VrmBriefingStage pose={activeStage.id} />
                </div>

                {/* Live stage actor chips derived from selected scenario */}
                <div className="z-10 flex flex-wrap items-center justify-between gap-1.5 pt-2 border-t border-[#D5CEC0]/70 text-[11px] text-[#475569]">
                  <span>Pose: {activeStage.stepLabel}</span>
                  {activeStage.actors.length > 0 && (
                    <span className="font-medium text-[#1F2933]">
                      {activeStage.actors.join(' · ')}
                    </span>
                  )}
                </div>
              </div>

              {/* Right 7 cols: Dynamic Platform Introduction & Content Note */}
              <div className="md:col-span-7 min-w-0 p-4 sm:p-5 lg:p-7 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#4A6FA5]">
                      SafeSpace Workplace · {briefing.scenarioTitle}
                    </span>
                    <span className="text-[11px] font-medium text-[#475569]">
                      {briefing.silenceSeconds}s silence · {briefing.decisionCount} decisions ·{' '}
                      {briefing.windowFormatted}
                    </span>
                  </div>

                  <Motion
                    fallback={
                      <h1 className="font-serif-report text-3xl font-semibold tracking-tight text-[#1F2933]">
                        The Quiet Floor
                      </h1>
                    }
                  >
                    <BlurText
                      text="The Quiet Floor"
                      trigger="load"
                      effect="blur"
                      animateBy="words"
                      className="font-serif-report text-3xl font-semibold tracking-tight text-[#1F2933]"
                    />
                  </Motion>

                  {/* Interactive 4-stage platform introduction tabs */}
                  <div className="mt-3 flex flex-wrap gap-1.5" role="tablist" aria-label="How the simulation works">
                    {briefing.stages.map((st, idx) => {
                      const active = idx === stageIndex
                      return (
                        <button
                          key={st.id}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => selectStage(idx)}
                          data-testid={`briefing-tab-${st.id}`}
                          className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-all cursor-pointer ${
                            active
                              ? 'border-[#4A6FA5] bg-[#4A6FA5] text-white shadow-2xs'
                              : 'border-[#CBD5E1] bg-white/80 text-[#475569] hover:border-[#4A6FA5] hover:text-[#1F2933]'
                          }`}
                        >
                          {st.stepLabel}
                        </button>
                      )
                    })}
                  </div>

                  {/* Animated stage briefing card */}
                  <div className="mt-3 rounded-xl border border-[#D5CEC0] bg-white/92 p-3.5 min-h-[104px] shadow-2xs">
                    {(() => {
                      const stageBody = (
                        <div key={activeStage.id} data-testid="briefing-stage-panel">
                          <div className="text-sm font-semibold text-[#1F2933]">
                            {activeStage.headline}
                          </div>
                          <p className="mt-1 text-xs leading-relaxed text-[#475569]">
                            {activeStage.summary}
                          </p>
                        </div>
                      )

                      return (
                        <Motion fallback={stageBody}>
                          <motion.div
                            key={`${selectedScenario}-${activeStage.id}`}
                            initial={{ opacity: 0.2, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.25, ease: 'easeOut' }}
                          >
                            {stageBody}
                          </motion.div>
                        </Motion>
                      )
                    })()}
                  </div>
                </div>

                {/* Verbatim pre-run Content Note (Section 17) */}
                <div className="rounded-xl border border-[#D5CEC0] bg-white/85 px-3.5 py-2.5 text-xs leading-relaxed text-[#334155]">
                  <span className="font-semibold text-[#1F2933]">Content Note: </span>
                  This is a training simulation about decision-making in emergencies. It contains no
                  graphic content. You can exit at any time.
                </div>

                {/* Scenario selector + launch */}
                <div className="space-y-2.5">
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setSelectedScenario('fire')}
                      data-testid="start-fire"
                      className={`rounded-xl border p-2.5 text-left transition-all cursor-pointer ${
                        selectedScenario === 'fire'
                          ? 'border-[#4A6FA5] bg-[#4A6FA5] text-white shadow-sm'
                          : 'border-[#CBD5E1] bg-white/95 text-[#1F2933] hover:border-[#4A6FA5]'
                      }`}
                    >
                      <div className="text-xs font-semibold">Floor 4 — Fire</div>
                      <div
                        className={`text-[11px] mt-0.5 ${
                          selectedScenario === 'fire' ? 'text-white/85' : 'text-[#475569]'
                        }`}
                      >
                        Primary scenario · {buildPlatformBriefing('fire').decisionCount} decisions
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSelectedScenario('earthquake')}
                      data-testid="start-earthquake"
                      className={`rounded-xl border p-2.5 text-left transition-all cursor-pointer ${
                        selectedScenario === 'earthquake'
                          ? 'border-[#4A6FA5] bg-[#4A6FA5] text-white shadow-sm'
                          : 'border-[#CBD5E1] bg-white/95 text-[#1F2933] hover:border-[#4A6FA5]'
                      }`}
                    >
                      <div className="text-xs font-semibold">Floor 4 — Tremor</div>
                      <div
                        className={`text-[11px] mt-0.5 ${
                          selectedScenario === 'earthquake' ? 'text-white/85' : 'text-[#475569]'
                        }`}
                      >
                        Earthquake · {buildPlatformBriefing('earthquake').decisionCount} decisions
                      </div>
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                    <span className="text-[11px] text-[#475569]">
                      {assetsReady
                        ? `3D environment ready · Begins with ${briefing.silenceSeconds}s silence`
                        : 'Preparing 3D Floor 4 environment…'}
                    </span>
                    <button
                      type="button"
                      onClick={() => startRun(selectedScenario)}
                      data-testid="continue-sim"
                      className="rounded-lg bg-[#1F2933] px-4 py-2 text-xs font-semibold text-[#F6F1E7] shadow-sm hover:bg-[#334155] hover:-translate-y-0.5 transition-all cursor-pointer"
                    >
                      Continue to Floor 4
                    </button>
                  </div>
                </div>
              </div>
            </MotionPanel>
          </DepthCard>
        </div>

        {/* Footer */}
        <footer className="shrink-0 text-center text-xs text-[#1F2933] bg-[#F6F1E7]/85 backdrop-blur-md rounded-full px-4 py-1.5 mx-auto border border-white/75 shadow-xs">
          TRAINING SIMULATION · Pure client-side · No network requests or tracking
        </footer>
      </div>
    </div>
  )
}
