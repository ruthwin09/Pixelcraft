import { useEffect, useMemo, useRef, useState } from 'react'
import html2canvas from 'html2canvas'
import { Motion } from '../a11y/Motion'
import { useCalm } from '../a11y/useCalm'
import { FloorPlanSvg } from '../art/FloorPlanSvg'
import {
  BetterSequenceDiagramSvg,
  FifteenSecondsPosterSvg,
  PeopleSilhouetteRow,
} from '../art/ReportArt'
import BlurText from '../components/reactbits/BlurText'
import CountUp from '../components/reactbits/CountUp'
import DecryptedText from '../components/reactbits/DecryptedText'
import SpotlightCard from '../components/reactbits/SpotlightCard'
import { formatCountdown, TOTAL_RUN_DURATION_MS } from '../engine/clock'
import { buildReport } from '../engine/report'
import { useSimStore } from '../engine/store'
import { CityScene } from '../scene3d/CityScene'
import { CalmToggle } from '../ui/CalmToggle'

export function IncidentReport() {
  const { calm } = useCalm()
  const log = useSimStore((s) => s.log)
  const hidden = useSimStore((s) => s.hidden)
  const seed = useSimStore((s) => s.seed)
  const scenarioId = useSimStore((s) => s.scenarioId)
  const runNumber = useSimStore((s) => s.runNumber)
  const cameraPerspective = useSimStore((s) => s.cameraPerspective)
  const setCameraPerspective = useSimStore((s) => s.setCameraPerspective)
  const replay = useSimStore((s) => s.replay)
  const exitRun = useSimStore((s) => s.exitRun)
  const setCreditsOpen = useSimStore((s) => s.setCreditsOpen)
  const saveBestRun = useSimStore((s) => s.saveBestRun)

  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({})
  const [downloading, setDownloading] = useState(false)
  const reportContainerRef = useRef<HTMLDivElement | null>(null)

  const report = useMemo(
    () => buildReport(log, hidden, seed, scenarioId),
    [log, hidden, seed, scenarioId],
  )

  useEffect(() => {
    saveBestRun(report.outcomeTier)
  }, [report.outcomeTier, saveBestRun])

  const evacuatedCount = useMemo(
    () => report.people.filter((p) => p.status !== 'was reached later').length,
    [report.people],
  )

  const consequenceSeverity =
    report.outcomeTier === 'D'
      ? 0.95
      : report.outcomeTier === 'C'
        ? 0.72
        : report.outcomeTier === 'B'
          ? 0.45
          : 0.2

  const firstActionSec =
    report.timeToFirstActionMs !== null
      ? Number((report.timeToFirstActionMs / 1000).toFixed(1))
      : null

  const formattedDate = useMemo(
    () =>
      new Intl.DateTimeFormat('en-IN', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      }).format(new Date()),
    [],
  )

  const toggleRow = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  const handleDownloadPng = async () => {
    const target = reportContainerRef.current
    if (!target || downloading) return
    setDownloading(true)
    try {
      const canvas = await html2canvas(target, {
        backgroundColor: '#0E1116',
        scale: 1.5,
        useCORS: true,
      })
      const url = canvas.toDataURL('image/png')
      const link = document.createElement('a')
      link.download = `the-quiet-floor-report-run-${runNumber}.png`
      link.href = url
      link.click()
    } catch {
      // Fallback to print dialog if canvas export is unavailable
      window.print()
    } finally {
      setDownloading(false)
    }
  }

  return (
    <div
      className="min-h-screen bg-[#0E1116] text-[#F6F1E7] relative overflow-x-hidden"
      data-testid="incident-report"
    >
      {/* Top sticky utility bar */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0E1116]/90 backdrop-blur-md px-6 py-3 flex items-center justify-between no-print">
        <div className="flex items-center gap-3">
          <span
            className="inline-flex items-center gap-1.5 rounded-full border border-[#E0A33A]/40 bg-[#E0A33A]/10 px-2.5 py-0.5 text-[11px] font-semibold tracking-wider text-[#E0A33A] uppercase"
            data-testid="training-chip"
          >
            TRAINING SIMULATION
          </span>
          <span className="text-xs text-[#94A3B8]">
            Run #{runNumber} · {formattedDate}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <CalmToggle dark />
          <button
            type="button"
            onClick={() => replay()}
            data-testid="replay-top"
            className="rounded-full bg-[#E0A33A] px-3.5 py-1 text-xs font-semibold text-[#0E1116] hover:bg-[#eab354] cursor-pointer"
          >
            Replay
          </button>
          <button
            type="button"
            onClick={() => exitRun()}
            className="rounded-full border border-white/20 px-3 py-1 text-xs text-[#CBD5E1] hover:bg-white/10 cursor-pointer"
          >
            Exit
          </button>
        </div>
      </header>

      <div ref={reportContainerRef} className="relative">
        {/* Background watermark */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 flex items-center justify-center opacity-[0.03] select-none"
        >
          <span className="font-serif-report text-[8vw] tracking-widest uppercase">
            TRAINING SIMULATION
          </span>
        </div>

        {/* 1. COVER (with full-bleed 3D report sequence & live 1st/2nd/3rd view behind glass header) */}
        <section className="relative min-h-[70vh] flex items-end border-b border-white/10 overflow-hidden">
          <div className="absolute inset-0">
            <CityScene
              mode="report"
              scenarioId={scenarioId}
              perspective={cameraPerspective}
              hazardLevel={0.78}
              consequenceSeverity={consequenceSeverity}
              evacuatedCount={evacuatedCount}
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0E1116] via-[#0E1116]/65 to-[#0E1116]/30" />
          </div>

          <div className="relative z-10 mx-auto w-full max-w-5xl px-6 py-14">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3 text-xs text-[#CBD5E1]">
              <div className="flex flex-wrap items-center gap-3">
                <span className="rounded border border-[#E0A33A]/50 bg-[#E0A33A]/15 px-2.5 py-0.5 font-semibold text-[#E0A33A] uppercase tracking-wider">
                  TRAINING SIMULATION
                </span>
                <span>Run #{runNumber}</span>
                <span>·</span>
                <span>{formattedDate}</span>
                <span>·</span>
                <span
                  className="rounded-full border border-white/20 bg-white/10 px-3 py-0.5 font-semibold text-[#F6F1E7]"
                  data-testid="outcome-tier-badge"
                >
                  Tier {report.outcomeTier} — {report.tierLabel}
                </span>
              </div>

              <div className="inline-flex items-center rounded-lg border border-white/15 bg-[#0E1116]/80 p-0.5 text-[11px] no-print">
                {(['1st', '2nd', '3rd'] as const).map((persp) => (
                  <button
                    key={persp}
                    type="button"
                    onClick={() => setCameraPerspective(persp)}
                    className={`rounded-md px-2.5 py-1 font-medium cursor-pointer ${
                      cameraPerspective === persp
                        ? 'bg-[#E0A33A] text-[#0E1116] font-semibold'
                        : 'text-[#CBD5E1] hover:text-white'
                    }`}
                  >
                    {persp} Person
                  </button>
                ))}
              </div>
            </div>

            <Motion
              fallback={
                <h1 className="font-serif-report text-4xl md:text-5xl font-semibold tracking-tight text-[#F6F1E7]">
                  {report.title}
                </h1>
              }
            >
              <BlurText
                text={report.title}
                trigger="load"
                effect="blur"
                animateBy="words"
                className="font-serif-report text-4xl md:text-5xl font-semibold tracking-tight text-[#F6F1E7]"
              />
            </Motion>

            <p className="mt-4 max-w-2xl text-lg text-[#E2E8F0] leading-relaxed">
              {report.headline}
            </p>
          </div>
        </section>

        {/* 2. THE FIRST FIFTEEN SECONDS POSTER (near-empty full-screen quiet pause before report) */}
        <section
          className="min-h-[82vh] flex flex-col items-center justify-center px-6 py-20 border-b border-white/10 text-center"
          data-testid="first-fifteen-seconds"
        >
          <div className="max-w-2xl space-y-6">
            <div className="text-xs uppercase tracking-[0.25em] text-[#94A3B8]">
              The First Fifteen Seconds
            </div>
            <FifteenSecondsPosterSvg waited={report.waitedForOthers} />
            {report.waitedForOthers ? (
              <p
                className="font-serif-report text-2xl md:text-4xl leading-snug text-[#F6F1E7]"
                data-testid="waited-for-others-line"
              >
                For fifteen seconds, you waited for someone else to lead.
              </p>
            ) : (
              <p
                className="font-serif-report text-2xl md:text-4xl leading-snug text-[#F6F1E7]"
                data-testid="acted-in-silence-line"
              >
                You acted after{' '}
                <span className="text-[#E0A33A]">
                  <Motion
                    fallback={<span>{firstActionSec ?? 0}</span>}
                  >
                    <CountUp to={firstActionSec ?? 0} decimals={1} duration={1.1} />
                  </Motion>
                </span>{' '}
                seconds. Most people wait.
              </p>
            )}
            <p className="text-sm text-[#94A3B8] max-w-md mx-auto">
              Nothing was announced during those fifteen seconds. In real incidents, the earliest
              margin belongs to the person who checks before waiting for permission.
            </p>
          </div>
        </section>

        {/* Main report body */}
        <div className="mx-auto max-w-5xl px-6 py-16 space-y-16">
          {/* Delayed consequence summary cards */}
          {report.delayedConsequences.length > 0 && (
            <section aria-labelledby="consequences-heading" className="space-y-4">
              <h2 id="consequences-heading" className="font-serif-report text-2xl text-[#F6F1E7]">
                What unfolded out of sight
              </h2>
              <div className="grid gap-3 md:grid-cols-2">
                {report.delayedConsequences.map((text, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-[#E0A33A]/25 bg-[#F6F1E7] p-4 text-sm leading-relaxed text-[#1F2933]"
                  >
                    {text}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* 3. RECONSTRUCTION TIMELINE (3 columns, expandable) */}
          <section aria-labelledby="timeline-heading" className="space-y-5">
            <div>
              <h2 id="timeline-heading" className="font-serif-report text-2xl text-[#F6F1E7]">
                Reconstruction Timeline
              </h2>
              <p className="text-sm text-[#94A3B8] mt-1">
                Every decision stayed calm on screen. Select any row to inspect the choice and exact
                clock time.
              </p>
            </div>

            {report.rows.length === 0 ? (
              <div className="rounded-xl border border-white/10 bg-[#171C24] p-5 text-sm text-[#CBD5E1]">
                No decisions were logged before exiting.
              </div>
            ) : (
              <div className="space-y-3">
                <div className="hidden md:grid grid-cols-3 gap-4 px-4 text-xs uppercase tracking-wider text-[#94A3B8]">
                  <div>What you saw</div>
                  <div>What was actually happening</div>
                  <div>What it cost</div>
                </div>

                {report.rows.map((row) => {
                  const isOpen = Boolean(expandedIds[row.decisionId])
                  const clockStr = formatCountdown(TOTAL_RUN_DURATION_MS - row.tMs)
                  return (
                    <div
                      key={row.decisionId}
                      className="rounded-xl border border-white/10 bg-[#171C24] overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() => toggleRow(row.decisionId)}
                        aria-expanded={isOpen}
                        className="w-full text-left p-4 hover:bg-white/[0.03] cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2 mb-2.5">
                          <span className="text-xs font-semibold uppercase tracking-wider text-[#E0A33A]">
                            {row.decisionId} · {row.title}
                          </span>
                          <span className="text-xs tabular-nums text-[#94A3B8]">
                            Remaining {clockStr} {isOpen ? '▲' : '▼'}
                          </span>
                        </div>

                        <div className="grid md:grid-cols-3 gap-4 text-sm leading-relaxed">
                          <div className="text-[#CBD5E1]">{row.whatYouSaw}</div>
                          <div className="text-[#F6F1E7] font-medium">
                            <Motion fallback={<span>{row.whatWasHappening}</span>}>
                              <DecryptedText
                                text={row.whatWasHappening}
                                effect="fade"
                                animateOn="view"
                                speed={28}
                              />
                            </Motion>
                          </div>
                          <div className="text-[#E0A33A]/90">{row.whatItCost}</div>
                        </div>
                      </button>

                      {isOpen && (
                        <div className="border-t border-white/10 bg-[#11151C] px-4 py-3 text-xs text-[#CBD5E1] flex flex-wrap items-center justify-between gap-2">
                          <span>
                            Recorded choice:{' '}
                            <strong className="text-[#F6F1E7]">{row.choiceLabel}</strong>
                          </span>
                          <span className="tabular-nums text-[#94A3B8]">
                            Elapsed: {(row.tMs / 1000).toFixed(1)} s
                          </span>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </section>

          {/* 4. THE PEOPLE ON THE FLOOR */}
          <section aria-labelledby="people-heading" className="space-y-4">
            <h2 id="people-heading" className="font-serif-report text-2xl text-[#F6F1E7]">
              The People on the Floor
            </h2>
            <PeopleSilhouetteRow people={report.people} />
          </section>

          {/* 5. OBEY OR DECIDE */}
          <section aria-labelledby="obey-heading">
            {(() => {
              const cardInner = (
                <div className="p-6 md:p-8 space-y-3">
                  <div className="text-xs uppercase tracking-widest text-[#E0A33A]">
                    Obey or Decide
                  </div>
                  <h2 id="obey-heading" className="font-serif-report text-2xl md:text-3xl text-[#F6F1E7]">
                    Two voices spoke calmly and were wrong. You followed{' '}
                    <span className="text-[#E0A33A]">
                      <Motion fallback={<span>{report.followedFalseAuthority}</span>}>
                        <CountUp to={report.followedFalseAuthority} duration={0.8} />
                      </Motion>
                    </span>{' '}
                    of them.
                  </h2>
                  <p className="text-sm md:text-base text-[#CBD5E1] max-w-2xl leading-relaxed">
                    Authority can be mistaken. Calm is not the same as correct. Responsibility cannot
                    be handed to a voice on a speaker.
                  </p>
                </div>
              )

              return (
                <Motion
                  fallback={
                    <div className="rounded-2xl border border-[#E0A33A]/35 bg-[#171C24]">
                      {cardInner}
                    </div>
                  }
                >
                  <SpotlightCard
                    theme="dark"
                    spotlightColor="rgba(224, 163, 58, 0.16)"
                    ambient={false}
                    className="rounded-2xl border border-[#E0A33A]/35 bg-[#171C24]"
                  >
                    {cardInner}
                  </SpotlightCard>
                </Motion>
              )
            })()}
          </section>

          {/* 6. A BETTER VERSION OF THIS RUN */}
          <section aria-labelledby="better-heading" className="space-y-5">
            <div>
              <h2 id="better-heading" className="font-serif-report text-2xl text-[#F6F1E7]">
                A Better Version of This Run
              </h2>
              <p className="text-sm text-[#94A3B8] mt-1">
                Practised sequence from Floor 4 across the street to the assembly plaza.
              </p>
            </div>

            <BetterSequenceDiagramSvg />

            <div className="grid md:grid-cols-2 gap-4 items-stretch">
              <div className="rounded-xl border border-white/10 bg-[#FAF6EE] p-3">
                <FloorPlanSvg
                  phase="live"
                  hazardLevel={0.1}
                  harisCueVisible={false}
                  lastInitiativeTarget={null}
                  onHotspotActivate={() => {}}
                  showAssemblyArrow
                />
              </div>
              <div className="rounded-xl border border-white/10 overflow-hidden min-h-[260px]">
                <CityScene
                  mode="report"
                  scenarioId={scenarioId}
                  perspective={cameraPerspective}
                  hazardLevel={0.35}
                  consequenceSeverity={consequenceSeverity}
                  evacuatedCount={5}
                />
              </div>
            </div>
          </section>

          {/* 7. TAKE THIS WITH YOU (REAL WORLD) */}
          <section
            aria-labelledby="realworld-heading"
            className="rounded-2xl border border-[#E0A33A]/30 bg-[#F6F1E7] p-6 md:p-8 text-[#1F2933] space-y-3"
          >
            <div className="text-xs font-semibold uppercase tracking-widest text-[#4A6FA5]">
              Take This With You (Real World)
            </div>
            <h2 id="realworld-heading" className="font-serif-report text-2xl font-semibold">
              In an actual emergency
            </h2>
            <p className="text-sm md:text-base leading-relaxed text-[#334155]">
              In India, call <strong>112</strong> (national emergency number) or <strong>101</strong>{' '}
              (fire). Know your two nearest exits. Do not use lifts in a fire. Close doors behind
              you. Tell the warden who is missing.
            </p>
          </section>

          {/* 8. ACTION BUTTONS */}
          <footer className="pt-4 pb-10 border-t border-white/10 flex flex-wrap items-center justify-between gap-4 no-print">
            <div className="text-xs text-[#94A3B8]">
              TRAINING SIMULATION · Calm Mode: {calm ? 'On' : 'Off'} · Pure client-side report
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => replay()}
                data-testid="replay-button"
                className="rounded-lg bg-[#E0A33A] px-5 py-2.5 text-sm font-semibold text-[#0E1116] hover:bg-[#eab354] cursor-pointer"
              >
                Replay
              </button>
              <button
                type="button"
                onClick={handleDownloadPng}
                disabled={downloading}
                className="rounded-lg border border-white/20 bg-white/5 px-4 py-2.5 text-sm font-medium text-[#F6F1E7] hover:bg-white/10 cursor-pointer disabled:opacity-50"
              >
                {downloading ? 'Preparing PNG…' : 'Download report (PNG)'}
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="rounded-lg border border-white/20 bg-white/5 px-4 py-2.5 text-sm font-medium text-[#F6F1E7] hover:bg-white/10 cursor-pointer"
              >
                Print / Save PDF
              </button>
              <button
                type="button"
                onClick={() => setCreditsOpen(true)}
                className="rounded-lg border border-white/20 px-4 py-2.5 text-sm text-[#CBD5E1] hover:bg-white/10 cursor-pointer"
              >
                Credits
              </button>
              <button
                type="button"
                onClick={() => exitRun()}
                className="rounded-lg border border-white/20 px-4 py-2.5 text-sm text-[#CBD5E1] hover:bg-white/10 cursor-pointer"
              >
                Exit
              </button>
            </div>
          </footer>
        </div>
      </div>
    </div>
  )
}

export default IncidentReport
