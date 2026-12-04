import type { ReactNode } from 'react'
import { usePaSpeechAnnouncer } from '../a11y/announce'
import { useSimStore } from '../engine/store'
import { Chat } from './Chat'
import { DecisionCard } from './DecisionCard'
import { FloorMap } from './FloorMap'
import { Hud } from './Hud'
import { VrmLiveCompanion } from './VrmLiveCompanion'

interface PortalProps {
  cameraSlot?: ReactNode
}

/**
 * Main SafeSpace Workplace Portal (Section 8.2).
 * Fits 1366x768 up to 1920x1080 with zero page scroll during the run (R11).
 */
export function Portal({ cameraSlot }: PortalProps) {
  usePaSpeechAnnouncer()
  const setCreditsOpen = useSimStore((s) => s.setCreditsOpen)
  const phase = useSimStore((s) => s.phase)

  return (
    <div
      className="h-screen w-screen overflow-hidden flex flex-col bg-[#F6F1E7] text-[#1F2933]"
      data-testid="portal-shell"
    >
      <Hud />

      <main className="flex-1 min-h-0 p-2.5 grid grid-cols-12 gap-2.5 overflow-hidden">
        {/* Left 66% (8 cols): Left-edge Live 3D VRM Girl + Upgraded 3D Floor 4 Interior */}
        <div className="col-span-8 min-h-0 h-full flex gap-2.5 overflow-hidden">
          <VrmLiveCompanion />
          <div className="flex-1 min-w-0 h-full">
            <FloorMap />
          </div>
        </div>

        {/* Right 34% (4 cols): Camera 2 (16:9) + Chat + Decision Dock */}
        <div className="col-span-4 min-h-0 h-full flex flex-col gap-2 overflow-hidden">
          <div
            className="w-full aspect-video max-h-[clamp(110px,22vh,178px)] shrink-0 rounded-xl border border-[#D5CEC0] bg-[#E8E2D5] overflow-hidden relative"
            aria-label="Exterior Camera 2 feed"
          >
            {cameraSlot ?? (
              <div className="h-full w-full flex items-center justify-center text-xs text-[#475569]">
                Camera 2 · Exterior North-East Block
              </div>
            )}
            <div className="pointer-events-none absolute top-2 left-2 rounded bg-[#1F2933]/75 px-2 py-0.5 text-[10px] font-medium tracking-wide text-[#F6F1E7]">
              CAM 02 · EXTERIOR
            </div>
            {phase === 'silence' && (
              <span className="sr-only">Exterior camera view showing still office block.</span>
            )}
          </div>

          <Chat />
          <DecisionCard />
        </div>
      </main>

      <footer className="h-[28px] shrink-0 border-t border-[#D5CEC0] bg-[#FAF6EE] px-4 flex items-center justify-between text-[11px] text-[#475569]">
        <span>
          TRAINING SIMULATION · SafeSpace Workplace · All processing runs locally in your browser
        </span>
        <button
          type="button"
          onClick={() => setCreditsOpen(true)}
          className="hover:text-[#1F2933] underline underline-offset-2 cursor-pointer"
        >
          Credits
        </button>
      </footer>
    </div>
  )
}
