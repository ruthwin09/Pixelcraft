import { Suspense, lazy, useState } from 'react'
import { useCalm } from './a11y/useCalm'
import { useSimStore } from './engine/store'
import { CityScene } from './scene3d/CityScene'
import { CreditsModal } from './ui/CreditsModal'
import { Intro } from './ui/Intro'
import { Portal } from './ui/Portal'

const IncidentReport = lazy(() => import('./Report/IncidentReport'))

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
          <IncidentReport />
        </Suspense>
      )}
      <CreditsModal />
    </>
  )
}

export default App
