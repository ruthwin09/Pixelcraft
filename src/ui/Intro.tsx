import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { motion } from 'motion/react'
import { Motion, MotionPanel } from '../a11y/Motion'
import { useCalm } from '../a11y/useCalm'
import BlurText from '../components/reactbits/BlurText'
import { buildPlatformBriefing } from '../engine/introBriefing'
import type { ScenarioId } from '../engine/hidden'
import { useSimStore } from '../engine/store'
import { DisasterDiorama3D } from '../scene3d/DisasterDioramas3D'
import { VrmBriefingStage } from '../scene3d/VrmDemonstrator'
import { CalmToggle } from './CalmToggle'
import { DepthCard } from './DepthCard'
import { GuidanceSection } from './GuidanceSection'

interface IntroProps {
  backdrop?: ReactNode
  assetsReady?: boolean
}

const DISASTER_CARDS: Array<{
  id: 'fire' | 'quake' | 'flood'
  scenario: ScenarioId
  title: string
  meta: string
  body: string
  takeaway: string
}> = [
  {
    id: 'fire',
    scenario: 'fire',
    title: 'Surat commercial-building fire',
    meta: 'Surat, Gujarat · 24 May 2019',
    body: 'Smoke blocked the single staircase while occupants on the upper floor had little time to react.',
    takeaway: 'Before you need it, know a second way out.',
  },
  {
    id: 'quake',
    scenario: 'earthquake',
    title: 'Bhuj earthquake',
    meta: 'Gujarat · 26 January 2001',
    body: 'A magnitude 7.7 tremor struck at 8:46 am, leaving thousands of structures compromised within seconds.',
    takeaway: 'Drop, cover and hold on. Leave only after shaking stops.',
  },
  {
    id: 'flood',
    scenario: 'flood',
    title: 'Kerala monsoon floods',
    meta: 'Kerala · August 2018',
    body: 'Rising floodwater displaced more than 800,000 residents and cut off ground-level access rapidly.',
    takeaway: 'When water starts rising, move upward and out early.',
  },
]

/**
 * Editorial + 3D Opening Platform Experience:
 * - #about: "Disasters start quietly." + 3 live interactive 3D Disaster Dioramas
 * - #simulator: Full-bleed 3D city backdrop, 3D VRM humanoid demonstrator, dynamic briefing & launch
 * - #guidance: Tabbed Fire / Earthquake / Flood Before-During-After field guide
 * - Footer: 4-step journey rail & India emergency numbers (112, 101, 102/108, 1078)
 */
export function Intro({ backdrop, assetsReady = true }: IntroProps) {
  const { calm } = useCalm()
  const storeScenario = useSimStore((s) => s.scenarioId)
  const liveConsequences = useSimStore((s) => s.liveConsequences)
  const toggleLiveConsequences = useSimStore((s) => s.toggleLiveConsequences)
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

  const jumpToSimulator = (id: ScenarioId) => {
    setSelectedScenario(id)
    if (typeof document !== 'undefined') {
      document.getElementById('simulator')?.scrollIntoView({ behavior: calm ? 'auto' : 'smooth' })
    }
  }

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-[#0B1519] text-[#E9E6DC]">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-30 border-b border-white/15 bg-[#0A1215]/92 backdrop-blur-md px-4 lg:px-6 h-[56px] flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="font-semibold text-sm lg:text-base tracking-tight text-[#E9E6DC] whitespace-nowrap">
            Disaster Ready Simulator
          </span>
          <span
            className="inline-flex items-center gap-1.5 rounded-full border border-[#E3A64B]/45 bg-[#E3A64B]/10 px-2.5 py-0.5 text-[11px] font-semibold tracking-wider text-[#E3A64B] uppercase whitespace-nowrap shrink-0"
            data-testid="training-chip"
          >
            TRAINING SIMULATION
          </span>
        </div>

        <nav className="hidden md:flex items-center gap-1 text-xs font-medium text-[#9FB0B2]" aria-label="Site sections">
          <a href="#about" className="rounded-lg px-2.5 py-1.5 hover:bg-white/10 hover:text-[#E9E6DC]">
            About
          </a>
          <a href="#simulator" className="rounded-lg px-2.5 py-1.5 hover:bg-white/10 hover:text-[#E9E6DC]">
            3D Simulator
          </a>
          <a href="#guidance" className="rounded-lg px-2.5 py-1.5 hover:bg-white/10 hover:text-[#E9E6DC]">
            Guidance
          </a>
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <CalmToggle dark />
          <button
            type="button"
            onClick={() => setCreditsOpen(true)}
            className="rounded-full border border-white/20 px-3 py-1 text-xs font-medium text-[#CBD5E1] hover:bg-white/10 cursor-pointer"
          >
            Credits
          </button>
        </div>
      </header>

      {/* SECTION 1: #about — Editorial Opening + 3 Live 3D Disaster Dioramas */}
      <section
        id="about"
        className="relative px-6 pt-14 pb-16"
        style={{
          background:
            'radial-gradient(900px 420px at 14% 0%, rgba(227, 166, 75, 0.14), transparent), #0B1519',
        }}
      >
        <div className="mx-auto max-w-6xl">
          <div className="text-xs font-semibold uppercase tracking-widest text-[#8FD0C7] mb-2">
            Official Emergency Behavioural Training Simulation
          </div>
          <Motion
            fallback={
              <h1 className="font-serif-report text-4xl sm:text-6xl font-semibold tracking-tight leading-[1.04] max-w-[14ch] text-[#E9E6DC]">
                Disasters start quietly.
              </h1>
            }
          >
            <BlurText
              text="Disasters start quietly."
              trigger="load"
              effect="blur"
              animateBy="words"
              className="font-serif-report text-4xl sm:text-6xl font-semibold tracking-tight leading-[1.04] max-w-[14ch] text-[#E9E6DC]"
            />
          </Motion>

          <div className="mt-5 max-w-2xl space-y-3 font-serif-report text-lg leading-relaxed text-[#CFD6D3]">
            <p>
              A damp patch. A faint smell. A tremor everyone explains away. In real emergencies,
              people lose the most time not to the hazard itself, but to doubt—waiting for someone
              else to move first.
            </p>
            <p>
              The Quiet Floor places you at your desk at 3:42 pm with a {briefing.windowFormatted}{' '}
              egress window, {briefing.silenceSeconds} seconds of unprompted silence, and calm
              announcements that contradict your senses—followed by a full 3D reconstruction.
            </p>
          </div>

          <div className="mt-7 flex flex-wrap gap-3">
            <a
              href="#simulator"
              className="rounded-xl bg-[#E9E6DC] px-5 py-2.5 text-sm font-bold text-[#0B1519] hover:bg-white transition-transform hover:-translate-y-0.5"
            >
              Launch 3D Simulator
            </a>
            <a
              href="#guidance"
              className="rounded-xl border border-white/20 px-5 py-2.5 text-sm font-semibold text-[#E9E6DC] hover:bg-white/10 transition-colors"
            >
              Read preparedness guide
            </a>
          </div>

          {/* 3 Live Interactive 3D Disaster Diorama Cards */}
          <ul className="mt-12 grid gap-5 md:grid-cols-3" aria-label="Three real-world disaster scenarios in 3D">
            {DISASTER_CARDS.map((card, idx) => (
              <Motion
                key={card.id}
                fallback={
                  <li className="rounded-2xl border border-white/15 bg-[#0D1A20] overflow-hidden flex flex-col">
                    <div className="h-[230px] w-full relative">
                      <DisasterDiorama3D kind={card.id} />
                    </div>
                    <div className="p-4 flex-1 flex flex-col justify-between">
                      <div>
                        <h3 className="font-semibold text-base text-[#E9E6DC]">{card.title}</h3>
                        <div className="text-xs text-[#9FB0B2] mt-0.5 mb-2">{card.meta}</div>
                        <p className="text-xs leading-relaxed text-[#CFD6D3]">{card.body}</p>
                      </div>
                      <div className="mt-3 pt-2.5 border-t border-white/10 flex items-center justify-between gap-2">
                        <span className="text-xs text-[#E3A64B]">{card.takeaway}</span>
                        <button
                          type="button"
                          onClick={() => jumpToSimulator(card.scenario)}
                          className="shrink-0 rounded-lg border border-white/20 px-2.5 py-1 text-[11px] font-semibold hover:bg-white/10 cursor-pointer"
                        >
                          Practice →
                        </button>
                      </div>
                    </div>
                  </li>
                }
              >
                <motion.li
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, delay: idx * 0.1, ease: 'easeOut' }}
                  className="rounded-2xl border border-white/15 bg-[#0D1A20] overflow-hidden flex flex-col shadow-lg"
                >
                  <div className="h-[230px] w-full relative border-b border-white/10">
                    <DisasterDiorama3D kind={card.id} />
                    <span className="pointer-events-none absolute top-2.5 left-2.5 rounded-full bg-black/55 px-2.5 py-0.5 text-[10px] font-medium text-[#E9E6DC] backdrop-blur-xs">
                      Interactive 3D · Drag to rotate
                    </span>
                  </div>
                  <div className="p-4 flex-1 flex flex-col justify-between">
                    <div>
                      <h3 className="font-semibold text-base text-[#E9E6DC]">{card.title}</h3>
                      <div className="text-xs text-[#9FB0B2] mt-0.5 mb-2">{card.meta}</div>
                      <p className="text-xs leading-relaxed text-[#CFD6D3]">{card.body}</p>
                    </div>
                    <div className="mt-3 pt-2.5 border-t border-white/10 flex items-center justify-between gap-2">
                      <span className="text-xs text-[#E3A64B]">{card.takeaway}</span>
                      <button
                        type="button"
                        onClick={() => jumpToSimulator(card.scenario)}
                        className="shrink-0 rounded-lg border border-white/20 px-2.5 py-1 text-[11px] font-semibold hover:bg-white/10 cursor-pointer"
                      >
                        Practice →
                      </button>
                    </div>
                  </div>
                </motion.li>
              </Motion>
            ))}
          </ul>
        </div>
      </section>

      {/* SECTION 2: #simulator — Full-Bleed 3D City + VRM Humanoid Demonstrator + Briefing */}
      <section
        id="simulator"
        className="relative min-h-[640px] border-t border-white/15 bg-[#DCE5F0] text-[#1F2933] py-10 px-4 lg:px-6 flex items-center"
      >
        <div className="absolute inset-0">{backdrop}</div>
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0B1519]/45 via-transparent to-[#0B1519]/50" />

        <div className="relative z-10 mx-auto w-full max-w-5xl">
          <DepthCard maxTiltDeg={2} className="w-full min-w-0">
            <MotionPanel className="w-full overflow-x-hidden rounded-2xl border border-white/80 bg-[#F6F1E7]/92 shadow-[0_24px_60px_-15px_rgba(11,21,25,0.45)] ring-1 ring-[#1F2933]/10 backdrop-blur-xl grid md:grid-cols-12">
              {/* Left 5 cols: Live 3D VRM Humanoid Demonstrator */}
              <div className="md:col-span-5 min-w-0 relative min-h-[300px] md:min-h-[450px] border-b md:border-b-0 md:border-r border-[#D5CEC0]/80 bg-gradient-to-b from-[#E5EDF7]/90 to-[#EFE8DA]/90 flex flex-col justify-between p-4">
                <div className="flex items-center justify-between gap-2 z-10">
                  <span className="rounded-full border border-[#4A6FA5]/30 bg-white/85 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#4A6FA5]">
                    3D Human Demonstration
                  </span>
                  <span className="text-[11px] font-medium text-[#475569]">
                    {activeStage.metricLabel}
                  </span>
                </div>

                <div className="flex-1 min-h-[240px] relative">
                  <VrmBriefingStage pose={activeStage.id} />
                </div>

                <div className="z-10 flex flex-wrap items-center justify-between gap-1.5 pt-2 border-t border-[#D5CEC0]/70 text-[11px] text-[#475569]">
                  <span>Pose: {activeStage.stepLabel}</span>
                  {activeStage.actors.length > 0 && (
                    <span className="font-medium text-[#1F2933]">
                      {activeStage.actors.join(' · ')}
                    </span>
                  )}
                </div>
              </div>

              {/* Right 7 cols: Dynamic Platform Walkthrough & Scenario Launch */}
              <div className="md:col-span-7 min-w-0 p-5 lg:p-7 flex flex-col justify-between gap-4">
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

                  <h2 className="font-serif-report text-3xl font-semibold tracking-tight text-[#1F2933]">
                    The Quiet Floor
                  </h2>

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

                  <div className="mt-3 rounded-xl border border-[#D5CEC0] bg-white/92 p-3.5 min-h-[104px] shadow-2xs">
                    <Motion
                      fallback={
                        <div key={activeStage.id} data-testid="briefing-stage-panel">
                          <div className="text-sm font-semibold text-[#1F2933]">
                            {activeStage.headline}
                          </div>
                          <p className="mt-1 text-xs leading-relaxed text-[#475569]">
                            {activeStage.summary}
                          </p>
                        </div>
                      }
                    >
                      <motion.div
                        key={`${selectedScenario}-${activeStage.id}`}
                        initial={{ opacity: 0.2, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.25, ease: 'easeOut' }}
                        data-testid="briefing-stage-panel"
                      >
                        <div className="text-sm font-semibold text-[#1F2933]">
                          {activeStage.headline}
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-[#475569]">
                          {activeStage.summary}
                        </p>
                      </motion.div>
                    </Motion>
                  </div>
                </div>

                {/* Verbatim pre-run Content Note (Section 17) */}
                <div className="rounded-xl border border-[#D5CEC0] bg-white/85 px-3.5 py-2.5 text-xs leading-relaxed text-[#334155]">
                  <span className="font-semibold text-[#1F2933]">Content Note: </span>
                  This is a training simulation about decision-making in emergencies. It contains no
                  graphic content. You can exit at any time.
                </div>

                {/* 3-Scenario Picker + Launch */}
                <div className="space-y-2.5">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedScenario('fire')}
                      data-testid="start-fire"
                      className={`rounded-xl border p-2.5 text-left transition-all cursor-pointer ${
                        selectedScenario === 'fire'
                          ? 'border-[#C2463A] bg-gradient-to-br from-[#E3A64B] to-[#C2463A] text-white shadow-sm'
                          : 'border-[#CBD5E1] bg-white/95 text-[#1F2933] hover:border-[#C2463A]'
                      }`}
                    >
                      <div className="text-xs font-semibold">Fire</div>
                      <div className={`text-[11px] mt-0.5 ${selectedScenario === 'fire' ? 'text-white/90' : 'text-[#475569]'}`}>
                        {buildPlatformBriefing('fire').decisionCount} decisions
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSelectedScenario('earthquake')}
                      data-testid="start-earthquake"
                      className={`rounded-xl border p-2.5 text-left transition-all cursor-pointer ${
                        selectedScenario === 'earthquake'
                          ? 'border-[#5C6B49] bg-gradient-to-br from-[#C79A5E] to-[#5C6B49] text-white shadow-sm'
                          : 'border-[#CBD5E1] bg-white/95 text-[#1F2933] hover:border-[#5C6B49]'
                      }`}
                    >
                      <div className="text-xs font-semibold">Earthquake</div>
                      <div className={`text-[11px] mt-0.5 ${selectedScenario === 'earthquake' ? 'text-white/90' : 'text-[#475569]'}`}>
                        {buildPlatformBriefing('earthquake').decisionCount} decisions
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSelectedScenario('flood')}
                      data-testid="start-flood"
                      className={`rounded-xl border p-2.5 text-left transition-all cursor-pointer ${
                        selectedScenario === 'flood'
                          ? 'border-[#2B4B9B] bg-gradient-to-br from-[#4FB0D0] to-[#2B4B9B] text-white shadow-sm'
                          : 'border-[#CBD5E1] bg-white/95 text-[#1F2933] hover:border-[#2B4B9B]'
                      }`}
                    >
                      <div className="text-xs font-semibold">Tsunami &amp; Flood</div>
                      <div className={`text-[11px] mt-0.5 ${selectedScenario === 'flood' ? 'text-white/90' : 'text-[#475569]'}`}>
                        {buildPlatformBriefing('flood').decisionCount} decisions
                      </div>
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => toggleLiveConsequences()}
                        data-testid="toggle-live-consequences"
                        className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                          liveConsequences
                            ? 'border-[#4A6FA5] bg-[#4A6FA5]/15 text-[#1F2933]'
                            : 'border-[#CBD5E1] bg-white text-[#475569] hover:text-[#1F2933]'
                        }`}
                      >
                        Responses: {liveConsequences ? 'Immediate' : 'Delayed (Training)'}
                      </button>
                      <span className="text-[11px] text-[#475569] hidden sm:inline">
                        {assetsReady ? `${briefing.silenceSeconds}s silence` : 'Loading 3D…'}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          toggleLiveConsequences(true)
                          startRun(selectedScenario)
                        }}
                        data-testid="start-live-guided"
                        className="rounded-lg bg-[#4A6FA5] px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#3A5A88] hover:-translate-y-0.5 transition-all cursor-pointer"
                      >
                        Start with Live 3D Guide
                      </button>
                      <button
                        type="button"
                        onClick={() => startRun(selectedScenario)}
                        data-testid="continue-sim"
                        className="rounded-lg bg-[#1F2933] px-3.5 py-2 text-xs font-semibold text-[#F6F1E7] shadow-sm hover:bg-[#334155] hover:-translate-y-0.5 transition-all cursor-pointer"
                      >
                        Continue to Floor 4
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </MotionPanel>
          </DepthCard>
        </div>
      </section>

      {/* SECTION 3: #guidance — Practical Preparedness Guide */}
      <GuidanceSection onPracticeScenario={jumpToSimulator} />

      {/* SECTION 4: Editorial Footer with 4-Step Path & Emergency Numbers */}
      <footer className="border-t border-white/10 bg-[#070E11] px-6 py-12 text-[#E9E6DC]">
        <div className="mx-auto max-w-6xl space-y-10">
          <ol className="grid gap-4 sm:grid-cols-4">
            {[
              { href: '#about', label: 'Learn', sub: 'Why disasters catch us off guard' },
              { href: '#guidance', label: 'Prepare', sub: 'Steps for fire, earthquake and flood' },
              { href: '#simulator', label: 'Practice', sub: 'Run the 3D behavioural simulation' },
              { href: '#about', label: 'Assembly point', sub: 'Back to the top' },
            ].map((step, i) => (
              <li key={step.label} className="flex items-start gap-3">
                <span
                  className={`mt-1 h-3 w-3 shrink-0 rounded-full ${
                    i === 3 ? 'bg-[#E3A64B] ring-4 ring-[#E3A64B]/20' : 'bg-[#8FD0C7]'
                  }`}
                  aria-hidden="true"
                />
                <div>
                  <a href={step.href} className="text-sm font-bold hover:text-[#8FD0C7]">
                    {step.label}
                  </a>
                  <div className="text-xs text-[#9FB0B2]">{step.sub}</div>
                </div>
              </li>
            ))}
          </ol>

          <div className="grid gap-8 border-t border-white/10 pt-8 md:grid-cols-2">
            <div>
              <div className="font-semibold text-sm">Disaster Ready Simulator · The Quiet Floor</div>
              <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[#9FB0B2]">
                TRAINING SIMULATION ONLY. Pure client-side training material, not a replacement for
                your building’s official plan or fire drills. Zero network requests or data tracking.
              </p>
            </div>
            <div>
              <div className="font-semibold text-sm">In an emergency in India</div>
              <ul className="mt-2 grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[
                  ['112', 'All emergencies'],
                  ['101', 'Fire'],
                  ['102 / 108', 'Ambulance'],
                  ['1078', 'Disaster management'],
                ].map(([num, desc]) => (
                  <li key={num}>
                    <div className="text-xl font-bold tabular-nums text-[#E9E6DC]">{num}</div>
                    <div className="text-[11px] text-[#9FB0B2]">{desc}</div>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-xs text-[#9FB0B2]">
                Elsewhere, dial your local emergency number.
              </p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
