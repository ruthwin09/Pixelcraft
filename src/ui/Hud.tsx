import { useSimStore } from '../engine/store'
import { CalmToggle } from './CalmToggle'
import { Countdown } from './Countdown'
import { DangerMeter } from './DangerMeter'

export function Hud() {
  const phase = useSimStore((s) => s.phase)
  const elapsedMs = useSimStore((s) => s.elapsedMs)
  const hazardLevel = useSimStore((s) => s.hazardLevel)
  const muted = useSimStore((s) => s.muted)
  const ttsEnabled = useSimStore((s) => s.ttsEnabled)
  const toggleMute = useSimStore((s) => s.toggleMute)
  const toggleTts = useSimStore((s) => s.toggleTts)
  const exitRun = useSimStore((s) => s.exitRun)

  const isSilence = phase === 'silence'

  return (
    <header
      className="h-[56px] shrink-0 border-b border-[#D5CEC0] bg-[#FAF6EE] px-4 flex items-center justify-between gap-3"
      aria-label="Simulation status bar"
    >
      <div className="flex items-center gap-3 min-w-0">
        <span
          className="inline-flex items-center gap-1.5 rounded-full border border-[#4A6FA5]/30 bg-[#4A6FA5]/10 px-2.5 py-0.5 text-[11px] font-semibold tracking-wider text-[#4A6FA5] uppercase shrink-0"
          data-testid="training-chip"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-[#3E8E63]" aria-hidden="true" />
          TRAINING SIMULATION
        </span>
        <div className="hidden lg:flex items-center gap-2 text-xs text-[#475569] truncate">
          <span className="font-semibold text-[#1F2933]">SafeSpace Workplace</span>
          <span>·</span>
          <span>Floor 4</span>
          <span>·</span>
          <span>3:42 pm</span>
        </div>
      </div>

      <div className="flex items-center gap-2.5">
        <Countdown elapsedMs={elapsedMs} mutedChrome={isSilence} />
        <DangerMeter hazardLevel={hazardLevel} mutedChrome={isSilence} />
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <CalmToggle />
        <button
          type="button"
          onClick={() => toggleMute()}
          aria-pressed={muted}
          className="rounded-full border border-[#CBD5E1] bg-white px-2.5 py-1 text-xs font-medium text-[#1F2933] hover:bg-[#F1F5F9] cursor-pointer"
        >
          {muted ? 'Unmute' : 'Mute'}
        </button>
        <button
          type="button"
          onClick={() => toggleTts()}
          aria-pressed={ttsEnabled}
          title="Optional spoken PA announcements"
          className={`hidden xl:inline-flex rounded-full border px-2.5 py-1 text-xs font-medium cursor-pointer ${
            ttsEnabled
              ? 'border-[#4A6FA5] bg-[#4A6FA5]/15 text-[#1F2933]'
              : 'border-[#CBD5E1] bg-white text-[#475569] hover:bg-[#F1F5F9]'
          }`}
        >
          PA Voice: {ttsEnabled ? 'On' : 'Off'}
        </button>
        <button
          type="button"
          onClick={() => exitRun()}
          className="rounded-full border border-[#CBD5E1] bg-white px-3 py-1 text-xs font-semibold text-[#1F2933] hover:bg-[#EFE8DA] cursor-pointer"
        >
          Exit
        </button>
      </div>
    </header>
  )
}
