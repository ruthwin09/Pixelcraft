import { Suspense, lazy, useState } from 'react'
import { useCalm } from './a11y/useCalm'
import { useSimStore } from './engine/store'
import { CityScene } from './scene3d/CityScene'
import { CreditsModal } from './ui/CreditsModal'
import { Intro } from './ui/Intro'
import { Portal } from './ui/Portal'

const LazyReportPlaceholder = lazy(async () => ({
  default: function PlaceholderReport() {
    const replay = useSimStore((s) => s.replay)
    const exitRun = useSimStore((s) => s.exitRun)
    return (
      <div className="relative min-h-screen bg-[#0E1116] text-[#F6F1E7] p-8 flex flex-col items-center justify-center gap-4 overflow-hidden">
        <div className="absolute inset-0 opacity-45">
          <CityScene mode="report" hazardLevel={0.8} evacuatedCount={5} />
        </div>
        <div className="relative z-10 flex flex-col items-center gap-4">
          <span className="text-xs uppercase tracking-widest text-[#E0A33A]">
            TRAINING SIMULATION
          </span>
          <h1 className="font-serif-report text-3xl">Incident Report: Floor 4</h1>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => replay()}
              className="rounded-lg bg-[#E0A33A] px-4 py-2 text-sm font-semibold text-[#0E1116] cursor-pointer"
            >
              Replay
            </button>
            <button
              type="button"
              onClick={() => exitRun()}
              className="rounded-lg border border-white/20 px-4 py-2 text-sm cursor-pointer"
            >
              Exit
            </button>
          </div>
        </div>
      </div>
    )
  },
}))

export function App() {
  useCalm()
  const phase = useSimStore((s) => s.phase)
  const hazardLevel = useSimStore((s) => s.hazardLevel)
  const [assetsReady, setAssetsReady] = useState(false)

  return (
    <>
      {phase === 'intro' && (
        <Intro
          assetsReady={assetsReady}
          backdrop={
            <CityScene
              mode="intro"
              onReady={() => setAssetsReady(true)}
            />
          }
        />
      )}
      {(phase === 'silence' || phase === 'live') && (
        <Portal
          cameraSlot={
            <CityScene
              mode="camera2"
              hazardLevel={hazardLevel}
              silenceActive={phase === 'silence'}
            />
          }
        />
      )}
      {phase === 'report' && (
        <Suspense
          fallback={
            <div className="min-h-screen bg-[#0E1116] text-[#F6F1E7] flex items-center justify-center text-sm">
              Preparing Incident Report…
            </div>
          }
        >
          <LazyReportPlaceholder />
        </Suspense>
      )}
      <CreditsModal />
    </>
  )
}

export default App
