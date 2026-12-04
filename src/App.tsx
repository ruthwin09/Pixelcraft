import { Suspense, lazy, useEffect, useState } from 'react'
import { motion } from 'motion/react'
import { Motion } from './a11y/Motion'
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
  const scenarioId = useSimStore((s) => s.scenarioId)
  const cameraPerspective = useSimStore((s) => s.cameraPerspective)
  const hazardLevel = useSimStore((s) => Math.round(s.hazardLevel * 10) / 10)
  const [assetsReady, setAssetsReady] = useState(false)

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' })
    }
  }, [phase])

  const screenKey = phase === 'silence' || phase === 'live' ? 'run' : phase

  const content = (
    <>
      {phase === 'intro' && (
        <Intro
          assetsReady={assetsReady}
          backdrop={<CityScene mode="intro" onReady={() => setAssetsReady(true)} />}
        />
      )}
      {(phase === 'silence' || phase === 'live') && (
        <Portal
          cameraSlot={
            <CityScene
              mode="camera2"
              scenarioId={scenarioId}
              perspective={cameraPerspective}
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
    </>
  )

  return (
    <>
      <Motion fallback={content}>
        <motion.div
          key={screenKey}
          initial={{ opacity: 0.85 }}
          animate={{ opacity: 1 }}
          transition={{ duration: phase === 'report' ? 0.8 : 0.35, ease: 'easeOut' }}
          className="min-h-screen"
        >
          {content}
        </motion.div>
      </Motion>
      <CreditsModal />
    </>
  )
}

export default App
