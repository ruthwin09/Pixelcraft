import { useEffect, useState } from 'react'
import { MotionPanel } from '../a11y/Motion'
import { useSimStore } from '../engine/store'

/**
 * Reserved-height decision card dock (Section 8.2 & 12: zero layout shift).
 * Every option triggers the identical neutral acknowledge() transition (R5).
 * No right/wrong colours, no red flashes, no immediate score changes.
 */
export function DecisionCard() {
  const phase = useSimStore((s) => s.phase)
  const activeDecision = useSimStore((s) => s.activeDecision)
  const elapsedMs = useSimStore((s) => s.elapsedMs)
  const chooseOption = useSimStore((s) => s.chooseOption)
  const [fadingId, setFadingId] = useState<string | null>(null)

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && activeDecision && document.activeElement instanceof HTMLElement) {
        document.activeElement.blur()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [activeDecision])

  const handleSelect = (optionId: string) => {
    if (!activeDecision || fadingId) return
    const id = activeDecision.definition.id
    setFadingId(id)
    // Immediate state update; card wrapper animates out cleanly in <= 300ms
    chooseOption(optionId)
    setFadingId(null)
  }

  const remainingWindowSec = activeDecision
    ? Math.max(0, Math.ceil((activeDecision.expiresAtMs - elapsedMs) / 1000))
    : 0

  return (
    <section
      className="h-[224px] shrink-0 rounded-xl border border-[#D5CEC0] bg-white p-3 shadow-xs flex flex-col justify-between overflow-hidden"
      aria-label="Action selection dock"
      data-testid="decision-dock"
    >
      {phase === 'silence' || !activeDecision ? (
        <div className="h-full flex items-center justify-center text-xs text-[#64748B]">
          {phase === 'silence' ? '' : 'No active prompt right now.'}
        </div>
      ) : (
        <MotionPanel
          key={activeDecision.definition.id}
          className="h-full flex flex-col justify-between"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h2 className="text-xs font-semibold text-[#1F2933] truncate">
                {activeDecision.definition.title}
              </h2>
              <p className="text-xs text-[#475569] leading-snug mt-0.5 line-clamp-2">
                {activeDecision.definition.prompt}
              </p>
            </div>
            <span className="shrink-0 rounded bg-[#F1F5F9] px-1.5 py-0.5 text-[11px] font-medium tabular-nums text-[#475569]">
              {remainingWindowSec}s
            </span>
          </div>

          <div
            className={`grid gap-1.5 mt-2 ${
              activeDecision.options.length <= 2 ? 'grid-cols-1' : 'grid-cols-2'
            }`}
          >
            {activeDecision.options.map((opt, idx) => (
              <button
                key={opt.id}
                type="button"
                data-testid={`decision-option-${idx}`}
                onClick={() => handleSelect(opt.id)}
                className="text-left rounded-lg border border-[#CBD5E1] bg-[#FAF6EE] px-2.5 py-1.5 text-xs font-medium text-[#1F2933] hover:border-[#4A6FA5] hover:bg-[#EDF3FA] transition-colors cursor-pointer leading-snug"
              >
                {opt.label}
              </button>
            ))}
          </div>
        </MotionPanel>
      )}
    </section>
  )
}
