import { useEffect } from 'react'
import { motion } from 'motion/react'
import { Motion, MotionPanel } from '../a11y/Motion'
import { useSimStore } from '../engine/store'

/**
 * Reserved-height decision card dock (Section 8.2 & 12: zero layout shift).
 * Every option triggers the identical neutral acknowledge() transition (R5):
 * 300 ms ease-out fade, neutral rotated chat line, no HUD change.
 */
export function DecisionCard() {
  const phase = useSimStore((s) => s.phase)
  const activeDecision = useSimStore((s) => s.activeDecision)
  const elapsedSec = useSimStore((s) => Math.floor(s.elapsedMs / 1000))
  const quickTwoDecisionMode = useSimStore((s) => s.quickTwoDecisionMode)
  const quickRunCompleted = useSimStore((s) => s.quickRunCompleted)
  const nextQuickDecisionAtMs = useSimStore((s) => s.nextQuickDecisionAtMs)
  const logLength = useSimStore((s) => s.log.length)
  const chooseOption = useSimStore((s) => s.chooseOption)
  const openReportNow = useSimStore((s) => s.openReportNow)
  const replay = useSimStore((s) => s.replay)

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && activeDecision && document.activeElement instanceof HTMLElement) {
        document.activeElement.blur()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [activeDecision])

  const remainingWindowSec = activeDecision
    ? Math.max(0, Math.ceil(activeDecision.expiresAtMs / 1000) - elapsedSec)
    : 0

  const cardBody = activeDecision ? (
    <div className="h-full flex flex-col justify-between" data-testid={`decision-card-${activeDecision.definition.id}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            {quickTwoDecisionMode && (
              <span className="rounded bg-[#4A6FA5]/12 px-1.5 py-0.5 text-[10px] font-semibold text-[#4A6FA5] shrink-0">
                Decision {Math.min(2, logLength + 1)} / 2
              </span>
            )}
            <h2 className="text-xs font-semibold text-[#1F2933] truncate">
              {activeDecision.definition.title}
            </h2>
          </div>
          <p className="text-xs text-[#475569] leading-snug mt-0.5 line-clamp-2">
            {activeDecision.definition.prompt}
          </p>
        </div>
        <span className="shrink-0 rounded-md bg-[#F1F5F9] px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-[#475569]">
          {remainingWindowSec}s
        </span>
      </div>

      <div
        className={`grid gap-1.5 mt-1.5 overflow-y-auto pr-0.5 ${
          activeDecision.options.length <= 3 ? 'grid-cols-1' : 'grid-cols-2'
        }`}
      >
        {activeDecision.options.map((opt, idx) => (
          <Motion
            key={opt.id}
            fallback={
              <button
                type="button"
                data-testid={`decision-option-${idx}`}
                onClick={() => chooseOption(opt.id)}
                className="text-left rounded-lg border border-[#CBD5E1] bg-[#FAF6EE] px-2.5 py-1.5 text-xs font-medium text-[#1F2933] hover:border-[#4A6FA5] hover:bg-[#EDF3FA] cursor-pointer leading-snug"
              >
                {opt.label}
              </button>
            }
          >
            <motion.button
              type="button"
              data-testid={`decision-option-${idx}`}
              onClick={() => chooseOption(opt.id)}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22, delay: idx * 0.04, ease: 'easeOut' }}
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.99 }}
              className="text-left rounded-lg border border-[#CBD5E1] bg-[#FAF6EE] px-2.5 py-1.5 text-xs font-medium text-[#1F2933] hover:border-[#4A6FA5] hover:bg-[#EDF3FA] hover:shadow-2xs transition-colors cursor-pointer leading-snug"
            >
              {opt.label}
            </motion.button>
          </Motion>
        ))}
      </div>
    </div>
  ) : null

  return (
    <section
      className="h-[clamp(172px,29vh,232px)] shrink-0 rounded-xl border border-[#D5CEC0] bg-white p-2.5 shadow-sm flex flex-col justify-between overflow-hidden"
      aria-label="Action selection dock"
      data-testid="decision-dock"
    >
      {phase === 'silence' || !activeDecision ? (
        phase === 'silence' ? (
          <div className="h-full flex items-center justify-center text-xs text-[#475569]" />
        ) : quickTwoDecisionMode && quickRunCompleted ? (
          <div
            className="h-full flex flex-col items-center justify-center text-center gap-2 px-2"
            data-testid="quick-run-complete"
          >
            <div className="text-xs font-semibold text-[#1F2933]">
              2 Decisions Complete · Watch 3D Aftermath or Switch Disaster Above
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                data-testid="view-report-now"
                onClick={() => openReportNow()}
                className="rounded-lg bg-[#1F2933] px-3 py-1.5 text-xs font-semibold text-[#F6F1E7] hover:bg-[#334155] cursor-pointer"
              >
                View 3D Incident Report
              </button>
              <button
                type="button"
                onClick={() => replay()}
                className="rounded-lg border border-[#CBD5E1] bg-[#FAF6EE] px-3 py-1.5 text-xs font-semibold text-[#1F2933] hover:border-[#4A6FA5] cursor-pointer"
              >
                Replay Disaster
              </button>
            </div>
          </div>
        ) : quickTwoDecisionMode && nextQuickDecisionAtMs !== null ? (
          <div className="h-full flex items-center justify-center text-xs font-medium text-[#4A6FA5]">
            Loading Decision 2 of 2…
          </div>
        ) : (
          <div className="h-full flex items-center justify-center text-xs text-[#475569]">
            No active prompt right now.
          </div>
        )
      ) : (
        <Motion fallback={cardBody}>
          <MotionPanel
            key={activeDecision.definition.id}
            className="h-full"
            initial={{ opacity: 0.85, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
          >
            {cardBody}
          </MotionPanel>
        </Motion>
      )}
    </section>
  )
}
