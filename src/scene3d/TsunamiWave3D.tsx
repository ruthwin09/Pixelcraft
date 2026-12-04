import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { PlaneGeometry, type Mesh } from 'three'

interface TsunamiWave3DProps {
  visible: boolean
  /** 0..1 intensity (driven by environment curve during run, or outcome tier in report) */
  severity: number
  calm: boolean
  isReport?: boolean
}

/**
 * Procedural 3D Tsunami Surge & Floodwater Effect on Buildings.
 * Animates a real vertex-displaced wave crest rolling toward and flooding around the office & skyline
 * (static peak position in Calm Mode, R12).
 */
export function TsunamiWave3D({ visible, severity, calm, isReport = false }: TsunamiWave3DProps) {
  const waterMeshRef = useRef<Mesh | null>(null)
  const crestRef = useRef<Mesh | null>(null)
  const accumRef = useRef(0.1)

  const geometry = useMemo(() => new PlaneGeometry(48, 48, 22, 22), [])
  const baseZ = useMemo(() => {
    const pos = geometry.attributes.position
    const arr = new Float32Array(pos.count)
    for (let i = 0; i < pos.count; i += 1) {
      arr[i] = pos.getZ(i)
    }
    return arr
  }, [geometry])

  useEffect(() => {
    return () => {
      geometry.dispose()
    }
  }, [geometry])

  const surgeHeight = isReport
    ? 0.45 + severity * 1.45 // Up to 1.9 units high (submerging 1st-2nd floor of buildings on failure!)
    : 0.08 + severity * 0.95

  useFrame((state, delta) => {
    if (!visible || !waterMeshRef.current) return
    accumRef.current += delta
    if (!calm && accumRef.current < 0.05) return
    accumRef.current = 0
    const pos = geometry.attributes.position
    const t = calm ? 1.8 : state.clock.getElapsedTime()
    // Wave front travels forward in Z from +14 toward -6
    const waveFrontZ = calm
      ? -1.5
      : 10 - ((t * 2.2) % 20)

    for (let i = 0; i < pos.count; i += 1) {
      const vx = pos.getX(i)
      const vy = pos.getY(i) // maps to -Z after -PI/2 X rotation
      const worldZ = -vy

      const distToFront = worldZ - waveFrontZ
      const crest = Math.exp(-Math.pow(distToFront / 2.6, 2)) * (0.45 + severity * 0.95)
      const chop = calm
        ? 0
        : Math.sin(vx * 0.6 + t * 2.8) * 0.08 + Math.cos(worldZ * 0.5 - t * 2.1) * 0.07

      pos.setZ(i, baseZ[i] + crest + chop)
    }
    pos.needsUpdate = true
    geometry.computeVertexNormals()

    if (crestRef.current) {
      crestRef.current.position.z = waveFrontZ
      crestRef.current.position.y = surgeHeight + 0.38 + severity * 0.5
    }
  })

  if (!visible || severity <= 0.04) return null

  return (
    <group>
      <mesh
        ref={waterMeshRef}
        geometry={geometry}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, surgeHeight, 0]}
        receiveShadow
      >
        <meshPhysicalMaterial
          color="#1D6485"
          transparent
          opacity={0.78}
          roughness={0.12}
          metalness={0.16}
        />
      </mesh>

      {/* White foam surge crest */}
      <mesh ref={crestRef} position={[0, surgeHeight + 0.45, -1.5]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.26 + severity * 0.25, 0.34 + severity * 0.28, 34, 16]} />
        <meshStandardMaterial
          color="#DCEFF7"
          transparent
          opacity={0.68}
          roughness={0.45}
        />
      </mesh>
    </group>
  )
}
