import type { ScenarioId } from '../engine/hidden'
import { useSimStore } from '../engine/store'
import { CalmToggle } from './CalmToggle'
import { Countdown } from './Countdown'
import { DangerMeter } from './DangerMeter'

export function Hud() {
  const phase = useSimStore((s) => s.phase)
  const scenarioId = useSimStore((s) => s.scenarioId)
  const elapsedMs = useSimStore((s) => Math.floor(s.elapsedMs / 1000) * 1000)
  const hazardLevel = useSimStore((s) => Math.round(s.hazardLevel * 20) / 20)
  const muted = useSimStore((s) => s.muted)
  const ttsEnabled = useSimStore((s) => s.ttsEnabled)
  const switchScenarioLive = useSimStore((s) => s.switchScenarioLive)
  const toggleMute = useSimStore((s) => s.toggleMute)
  const toggleTts = useSimStore((s) => s.toggleTts)
  const exitRun = useSimStore((s) => s.exitRun)

  const isSilence = phase === 'silence'

  return (
    <header
      className="min-h-[56px] lg:h-[56px] shrink-0 border-b border-[#D5CEC0] bg-[#FAF6EE] px-3 py-1.5 lg:py-0 lg:px-4 flex flex-wrap lg:flex-nowrap items-center justify-between gap-2"
      aria-label="Simulation status bar"
    >
      <div className="flex items-center gap-2 min-w-0 shrink-0">
        <span
          className="inline-flex items-center gap-1.5 rounded-full border border-[#4A6FA5]/30 bg-[#4A6FA5]/10 px-2.5 py-0.5 text-[11px] font-semibold tracking-wider text-[#4A6FA5] uppercase whitespace-nowrap shrink-0"
          data-testid="training-chip"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-[#3E8E63]" aria-hidden="true" />
          TRAINING SIMULATION
        </span>
        <select
          aria-label="Select disaster scenario"
          data-testid="disaster-select"
          value={scenarioId}
          onChange={(e) => switchScenarioLive(e.target.value as ScenarioId)}
          className="rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1 text-xs font-semibold text-[#1F2933] shadow-2xs hover:border-[#4A6FA5] cursor-pointer"
        >
          <option value="fire">Disaster: Structural Fire</option>
          <option value="earthquake">Disaster: Earthquake</option>
          <option value="flood">Disaster: Tsunami &amp; Flood</option>
        </select>
        <div className="hidden xl:flex items-center gap-1.5 text-xs text-[#475569] truncate">
          <span className="font-semibold text-[#1F2933]">Floor 4</span>
          <span>·</span>
          <span>3:42 pm</span>
        </div>
      </div>

      <div className="flex items-center gap-2 min-w-0">
        <Countdown elapsedMs={elapsedMs} mutedChrome={isSilence} />
        <DangerMeter hazardLevel={hazardLevel} mutedChrome={isSilence} />
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <CalmToggle />
        <button
          type="button"
          onClick={() => toggleMute()}
          aria-pressed={muted}
          className="rounded-full border border-[#CBD5E1] bg-white px-2.5 py-1 text-xs font-medium text-[#1F2933] hover:bg-[#F1F5F9] cursor-pointer whitespace-nowrap"
        >
          {muted ? 'Unmute' : 'Mute'}
        </button>
        <button
          type="button"
          onClick={() => toggleTts()}
          aria-pressed={ttsEnabled}
          title="Optional spoken PA announcements"
          className={`hidden xl:inline-flex rounded-full border px-2.5 py-1 text-xs font-medium cursor-pointer whitespace-nowrap ${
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
          className="rounded-full border border-[#CBD5E1] bg-white px-3 py-1 text-xs font-semibold text-[#1F2933] hover:bg-[#EFE8DA] cursor-pointer whitespace-nowrap"
        >
          Exit
        </button>
      </div>
    </header>
  )
}
