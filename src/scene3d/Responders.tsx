import { useMemo, useRef } from 'react'
import { useGLTF } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import type { Group } from 'three'

interface RespondersProps {
  mode: 'intro' | 'camera2' | 'report'
  calm: boolean
}

const FIRE_TRUCK_URL = '/models/city/veiculos/caminhao_bombeiros.glb'
const AMBULANCE_URL = '/models/city/veiculos/ambulancia.glb'

/**
 * Fire truck and ambulance responder vehicles (Section 8.4).
 * In report mode, they enter along the road toward the office & assembly plaza
 * (rendered at their final arrived position when Calm Mode is active).
 */
export function Responders({ mode, calm }: RespondersProps) {
  const fireTruckGltf = useGLTF(FIRE_TRUCK_URL)
  const ambulanceGltf = useGLTF(AMBULANCE_URL)

  const fireTruckScene = useMemo(() => fireTruckGltf.scene.clone(), [fireTruckGltf.scene])
  const ambulanceScene = useMemo(() => ambulanceGltf.scene.clone(), [ambulanceGltf.scene])

  const truckRef = useRef<Group | null>(null)
  const ambRef = useRef<Group | null>(null)
  const progressRef = useRef(0)

  useFrame((_, delta) => {
    if (mode !== 'report' || calm) return
    progressRef.current = Math.min(1, progressRef.current + delta * 0.28)
    const t = progressRef.current
    if (truckRef.current) {
      truckRef.current.position.x = 4 - t * 3.1
    }
    if (ambRef.current) {
      ambRef.current.position.x = -4 + t * 2.6
    }
  })

  if (mode !== 'report') {
    // Parked neatly outside fire station during intro/live
    return (
      <group>
        <primitive
          object={fireTruckScene}
          position={[2.4, 0.02, -3.5]}
          rotation={[0, -Math.PI / 2, 0]}
          scale={0.65}
        />
      </group>
    )
  }

  const staticX = calm ? 0.9 : 4
  const staticAmbX = calm ? -1.4 : -4

  return (
    <group>
      <group ref={truckRef} position={[staticX, 0.02, 2.0]} rotation={[0, -Math.PI / 2, 0]}>
        <primitive object={fireTruckScene} scale={0.7} />
      </group>
      <group ref={ambRef} position={[staticAmbX, 0.02, 2.1]} rotation={[0, Math.PI / 2, 0]}>
        <primitive object={ambulanceScene} scale={0.7} />
      </group>
    </group>
  )
}
