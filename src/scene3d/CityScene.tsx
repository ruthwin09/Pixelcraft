import { Component, Suspense, useEffect, useMemo, useRef, type ReactNode } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Instance, Instances, Lightformer, useGLTF } from '@react-three/drei'
import { Mesh, type BufferGeometry, type Material } from 'three'
import { useCalm } from '../a11y/useCalm'
import type { ScenarioId } from '../engine/hidden'
import type { CameraPerspective } from '../engine/store'
import { Haze } from './Haze'
import { buildSurroundingCityGeometry, createFacadeTexture } from './map3dBuildings'
import { EarthquakeEffects3D, FireFlames3D } from './DisasterEffects3D'
import { TsunamiWave3D } from './TsunamiWave3D'
import {
  FIRE_STATION_WORLD_POS,
  NEIGHBOUR_WORLD_POS,
  OFFICE_WORLD_POS,
  PLAZA_WORLD_POS,
  SHRUB_POSITIONS,
  TREE_POSITIONS,
  getGrassPlacements,
  getRoadPlacements,
} from './layout'
import { PathLines } from './PathLines'
import { Responders } from './Responders'

export type CitySceneMode = 'intro' | 'camera2' | 'report'

interface CitySceneProps {
  mode: CitySceneMode
  scenarioId?: ScenarioId
  perspective?: CameraPerspective
  hazardLevel?: number
  consequenceSeverity?: number
  silenceActive?: boolean
  evacuatedCount?: number
  onReady?: () => void
}

const MODELS = {
  office: '/models/city/comercial/escritorio.glb',
  neighbourHigh: '/models/city/residencial/predio_alto.glb',
  apartments: '/models/city/residencial/predio_apartamentos.glb',
  fireStation: '/models/city/publicos/bombeiros.glb',
  hospital: '/models/city/publicos/hospital.glb',
  plaza: '/models/city/ruas/praca.glb',
  parking: '/models/city/ruas/estacionamento.glb',
  sidewalk: '/models/city/ruas/calcada.glb',
  grass: '/models/city/terreno/grama.glb',
  roadStraight: '/models/city/ruas/asfalto_reta.glb',
  roadCurve: '/models/city/ruas/asfalto_curva.glb',
  roadT: '/models/city/ruas/asfalto_t.glb',
  roadCross: '/models/city/ruas/asfalto_cruzamento.glb',
  tree: '/models/city/vegetacao/ipe_amarelo.glb',
  shrub: '/models/city/vegetacao/arbustos.glb',
  hydrant: '/models/city/mobiliario/hidrante.glb',
  lamp: '/models/city/mobiliario/poste_luz.glb',
  signal: '/models/city/mobiliario/semaforo.glb',
  busStop: '/models/city/mobiliario/ponto_onibus.glb',
  car: '/models/city/veiculos/carro.glb',
  bus: '/models/city/veiculos/onibus.glb',
  fireTruck: '/models/city/veiculos/caminhao_bombeiros.glb',
  ambulance: '/models/city/veiculos/ambulancia.glb',
} as const

// Preload all 23 city GLBs during module load / intro (Section 8.4, 12)
Object.values(MODELS).forEach((url) => {
  useGLTF.preload(url)
})

function extractFirstMesh(scene: { traverse: (cb: (obj: unknown) => void) => void }): {
  geometry: BufferGeometry | null
  material: Material | Material[] | null
} {
  let geometry: BufferGeometry | null = null
  let material: Material | Material[] | null = null
  scene.traverse((obj) => {
    if (!geometry && obj instanceof Mesh) {
      geometry = obj.geometry
      material = obj.material
    }
  })
  return { geometry, material }
}

function InstancedTiles({
  url,
  positions,
  rotationsY,
  scale = 1,
}: {
  url: string
  positions: readonly [number, number, number][]
  rotationsY?: readonly number[]
  scale?: number
}) {
  const gltf = useGLTF(url)
  const { geometry, material } = useMemo(() => extractFirstMesh(gltf.scene), [gltf.scene])

  if (!geometry || !material) return null

  return (
    <Instances geometry={geometry} material={material} limit={positions.length}>
      {positions.map((pos, idx) => (
        <Instance
          key={idx}
          position={pos}
          rotation={[0, rotationsY?.[idx] ?? 0, 0]}
          scale={scale}
        />
      ))}
    </Instances>
  )
}

function ModelAt({
  url,
  position,
  rotationY = 0,
  scale = 1,
}: {
  url: string
  position: [number, number, number]
  rotationY?: number
  scale?: number
}) {
  const gltf = useGLTF(url)
  const cloned = useMemo(() => gltf.scene.clone(), [gltf.scene])
  return <primitive object={cloned} position={position} rotation={[0, rotationY, 0]} scale={scale} />
}

function CameraRig({
  mode,
  perspective = '3rd',
  calm,
  silenceActive,
}: {
  mode: CitySceneMode
  perspective?: CameraPerspective
  calm: boolean
  silenceActive: boolean
}) {
  const { camera } = useThree()
  const baseRef = useRef<[number, number, number]>([6.5, 5.8, 7.5])
  const lookRef = useRef<[number, number, number]>([0, 0.9, -0.5])

  useEffect(() => {
    if (mode === 'intro') {
      baseRef.current = [7.5, 6.2, 8.2]
      lookRef.current = [0, 0.9, -0.5]
    } else if (mode === 'camera2') {
      baseRef.current = [3.9, 4.1, 3.6]
      lookRef.current = [OFFICE_WORLD_POS.x, 1.3, OFFICE_WORLD_POS.z]
    } else {
      // Report sequence supports 1st (street-level), 2nd (plaza/colleague), and 3rd (aerial block) views
      if (perspective === '1st') {
        baseRef.current = [0.6, 1.55, 2.2]
        lookRef.current = [OFFICE_WORLD_POS.x, 1.5, OFFICE_WORLD_POS.z]
      } else if (perspective === '2nd') {
        baseRef.current = [-1.8, 2.3, 4.4]
        lookRef.current = [0, 1.1, 0.2]
      } else {
        baseRef.current = [6.2, 7.4, 9.6]
        lookRef.current = [0, 0.5, 0.8]
      }
    }
    if (calm || silenceActive) {
      camera.position.set(...baseRef.current)
      camera.lookAt(...lookRef.current)
    }
  }, [mode, perspective, camera, calm, silenceActive])

  useFrame((state, delta) => {
    if (calm) return
    // During 15s silence (R3): only faintest ambient light/dust; no scripted camera motion
    if (mode === 'camera2' && silenceActive) return
    const t = state.clock.getElapsedTime()
    const [bx, by, bz] = baseRef.current
    const amp = mode === 'report' ? 0.35 : 0.25
    const tx = bx + Math.sin(t * 0.18) * amp
    const ty = by + Math.cos(t * 0.14) * 0.08
    const tz = bz + Math.cos(t * 0.18) * amp * 0.6
    const alpha = Math.min(1, delta * 3.0)
    camera.position.x += (tx - camera.position.x) * alpha
    camera.position.y += (ty - camera.position.y) * alpha
    camera.position.z += (tz - camera.position.z) * alpha
    camera.lookAt(...lookRef.current)
  })

  return null
}

function CityWorld({
  mode,
  scenarioId,
  perspective,
  hazardLevel,
  consequenceSeverity,
  silenceActive,
  evacuatedCount,
  calm,
  onReady,
}: {
  mode: CitySceneMode
  scenarioId: ScenarioId
  perspective: CameraPerspective
  hazardLevel: number
  consequenceSeverity: number
  silenceActive: boolean
  evacuatedCount: number
  calm: boolean
  onReady?: () => void
}) {
  const grassTiles = useMemo(() => getGrassPlacements(), [])
  const roads = useMemo(() => getRoadPlacements(), [])
  const surroundingGeometry = useMemo(() => buildSurroundingCityGeometry(), [])
  const facadeTexture = useMemo(() => createFacadeTexture(mode === 'report'), [mode])

  useEffect(() => {
    return () => {
      surroundingGeometry.dispose()
    }
  }, [surroundingGeometry])

  useEffect(() => {
    return () => {
      facadeTexture?.dispose()
    }
  }, [facadeTexture])

  const straightRoads = useMemo(() => roads.filter((r) => r.model === 'reta'), [roads])
  const curveRoads = useMemo(() => roads.filter((r) => r.model === 'curva'), [roads])
  const tRoads = useMemo(() => roads.filter((r) => r.model === 't'), [roads])

  useEffect(() => {
    onReady?.()
  }, [onReady])

  return (
    <>
      <CameraRig
        mode={mode}
        perspective={perspective}
        calm={calm}
        silenceActive={silenceActive}
      />

      {/* Procedural IBL only on full-screen Report (avoids heavy cubemap pass on small CAM 02 & Intro) */}
      {mode === 'report' && (
        <Environment resolution={64}>
          <Lightformer form="rect" intensity={1.4} position={[0, 10, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[20, 20, 1]} color="#F6F9FC" />
          <Lightformer form="rect" intensity={0.9} position={[12, 6, 8]} rotation={[0, -Math.PI / 3, 0]} scale={[12, 8, 1]} color="#FFF5E4" />
          <Lightformer form="rect" intensity={0.45} position={[-10, 4, -8]} rotation={[0, Math.PI / 3, 0]} scale={[12, 8, 1]} color="#D6E4F5" />
        </Environment>
      )}

      {/* Clean 3-point lighting */}
      <hemisphereLight args={['#EEF4FB', '#8C8270', mode === 'report' ? 0.65 : 1.08]} />
      <directionalLight
        position={[10, 14, 8]}
        intensity={mode === 'report' ? 1.1 : 1.45}
        color="#FFF8EB"
        castShadow={mode === 'report'}
        shadow-mapSize-width={512}
        shadow-mapSize-height={512}
      />
      <directionalLight position={[-8, 6, -6]} intensity={0.4} color="#DCE9F7" />

      {/* Surrounding realistic skyline adapted from cartesiancs/map3d (1 merged draw call) */}
      <mesh geometry={surroundingGeometry} castShadow receiveShadow>
        <meshStandardMaterial
          vertexColors
          map={facadeTexture ?? undefined}
          flatShading
          roughness={0.55}
          metalness={0.18}
        />
      </mesh>

      {/* Horizon ground pad for seamless depth */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.32, 0]} receiveShadow>
        <circleGeometry args={[36, 48]} />
        <meshStandardMaterial color={mode === 'report' ? '#131820' : '#C9D6C5'} roughness={0.95} />
      </mesh>

      {/* Grass grid instances */}
      <InstancedTiles
        url={MODELS.grass}
        positions={grassTiles.map((g) => [g.x, 0, g.z])}
      />
      {/* Base terrain under central lots */}
      <InstancedTiles
        url={MODELS.sidewalk}
        positions={[
          [OFFICE_WORLD_POS.x, 0, OFFICE_WORLD_POS.z],
          [NEIGHBOUR_WORLD_POS.x, 0, NEIGHBOUR_WORLD_POS.z],
          [FIRE_STATION_WORLD_POS.x, 0, FIRE_STATION_WORLD_POS.z],
          [-2, 0, 0],
          [2, 0, 0],
        ]}
      />

      {/* Road tiles */}
      <InstancedTiles
        url={MODELS.roadStraight}
        positions={straightRoads.map((r) => [r.x, 0, r.z])}
        rotationsY={straightRoads.map((r) => r.rotY)}
      />
      <InstancedTiles
        url={MODELS.roadCurve}
        positions={curveRoads.map((r) => [r.x, 0, r.z])}
        rotationsY={curveRoads.map((r) => r.rotY)}
      />
      {tRoads.map((r, i) => (
        <ModelAt key={i} url={MODELS.roadT} position={[r.x, 0, r.z]} rotationY={r.rotY} />
      ))}

      {/* Core buildings (front oriented to -Z / road); earthquake adds tilt/sway */}
      <group
        rotation={
          scenarioId === 'earthquake' && mode !== 'intro' && !silenceActive
            ? [0, 0, (mode === 'report' ? consequenceSeverity : hazardLevel * 0.55) * 0.085]
            : [0, 0, 0]
        }
      >
        <ModelAt
          url={MODELS.office}
          position={[OFFICE_WORLD_POS.x, 0, OFFICE_WORLD_POS.z]}
          rotationY={Math.PI}
        />
        <ModelAt
          url={MODELS.neighbourHigh}
          position={[NEIGHBOUR_WORLD_POS.x, 0, NEIGHBOUR_WORLD_POS.z]}
          rotationY={Math.PI}
        />
      </group>
      <ModelAt
        url={MODELS.fireStation}
        position={[FIRE_STATION_WORLD_POS.x, 0, FIRE_STATION_WORLD_POS.z]}
        rotationY={Math.PI}
      />
      <group
        rotation={
          scenarioId === 'earthquake' && mode !== 'intro' && !silenceActive
            ? [
                (mode === 'report' ? consequenceSeverity : hazardLevel * 0.55) * 0.06,
                0,
                -(mode === 'report' ? consequenceSeverity : hazardLevel * 0.55) * 0.06,
              ]
            : [0, 0, 0]
        }
      >
        <ModelAt url={MODELS.apartments} position={[-2, 0, 0]} rotationY={0} />
      </group>
      <ModelAt url={MODELS.hospital} position={[2, 0, 0]} rotationY={0} />
      <ModelAt url={MODELS.parking} position={[0, 0, 0]} rotationY={0} />
      <ModelAt url={MODELS.plaza} position={[PLAZA_WORLD_POS.x, 0, PLAZA_WORLD_POS.z]} />

      {/* Vegetation instances */}
      <InstancedTiles url={MODELS.tree} positions={TREE_POSITIONS} scale={0.9} />
      <InstancedTiles url={MODELS.shrub} positions={SHRUB_POSITIONS} scale={0.9} />

      {/* Street furniture & ambient traffic */}
      <ModelAt url={MODELS.hydrant} position={[0.75, 0.05, -1.1]} />
      <ModelAt url={MODELS.lamp} position={[-0.85, 0.05, 1.1]} />
      <ModelAt url={MODELS.signal} position={[3.1, 0.05, 1.1]} />
      <ModelAt url={MODELS.busStop} position={[-1.1, 0.05, 3.1]} />
      <ModelAt url={MODELS.car} position={[-3.2, 0.02, -4.0]} rotationY={Math.PI / 2} scale={0.65} />
      <ModelAt url={MODELS.bus} position={[4.0, 0.02, -1.2]} rotationY={0} scale={0.65} />

      {/* Roof vent haze driven strictly by environment hazard (or heavy report smoke on failure) */}
      <Haze
        hazardLevel={mode === 'report' ? Math.max(hazardLevel, consequenceSeverity) : hazardLevel}
        calm={calm}
        active={scenarioId !== 'flood' && mode !== 'intro' && !silenceActive}
      />

      {/* Exterior Structural Fire Flames & Glow on Floor 4 of Office Tower */}
      <FireFlames3D
        visible={scenarioId === 'fire' && mode !== 'intro' && !silenceActive}
        position={[OFFICE_WORLD_POS.x + 0.15, 1.18, OFFICE_WORLD_POS.z + 0.62]}
        scale={0.85}
        intensity={mode === 'report' ? consequenceSeverity * 1.4 : 0.45 + hazardLevel}
        calm={calm}
      />

      {/* Exterior Earthquake Road Cracks & Dust Plumes */}
      <EarthquakeEffects3D
        mode="exterior"
        visible={scenarioId === 'earthquake' && mode !== 'intro' && !silenceActive}
        severity={mode === 'report' ? consequenceSeverity : hazardLevel}
        calm={calm}
      />

      {/* Realistic 3D Tsunami & Floodwater Surge on Buildings */}
      <TsunamiWave3D
        visible={scenarioId === 'flood' && mode !== 'intro' && !silenceActive}
        severity={mode === 'report' ? consequenceSeverity : hazardLevel}
        calm={calm}
        isReport={mode === 'report'}
      />

      {/* Responders & evacuation route lines */}
      <Responders mode={mode} calm={calm} />
      <PathLines visible={mode === 'report'} evacuatedCount={evacuatedCount} />
    </>
  )
}

class SceneErrorBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false }
  static getDerivedStateFromError() {
    return { hasError: true }
  }
  render() {
    if (this.state.hasError) return this.props.fallback
    return this.props.children
  }
}

export function CityScene({
  mode,
  scenarioId = 'fire',
  perspective = '3rd',
  hazardLevel = 0.08,
  consequenceSeverity = 0.65,
  silenceActive = false,
  evacuatedCount = 5,
  onReady,
}: CitySceneProps) {
  const { calm } = useCalm()
  const bg = mode === 'report' ? '#0E1116' : '#DCE5F0'

  const fallbackBox = (
    <div
      className="h-full w-full flex items-center justify-center text-xs"
      style={{ backgroundColor: bg, color: mode === 'report' ? '#CBD5E1' : '#475569' }}
    >
      Exterior Block View · Floor 4
    </div>
  )

  return (
    <SceneErrorBoundary fallback={fallbackBox}>
      <div className="h-full w-full" data-testid={`city-scene-${mode}`} data-frameloop={calm ? 'demand' : 'always'}>
        <Canvas
          shadows={mode === 'report'}
          dpr={mode === 'camera2' ? 1 : [1, 1.25]}
          frameloop={calm ? 'demand' : 'always'}
          camera={{ fov: 42, near: 0.2, far: 120, position: [6.5, 5.8, 7.5] }}
          gl={{ antialias: true, powerPreference: 'default' }}
        >
          <color attach="background" args={[bg]} />
          <fog attach="fog" args={[bg, 18, 48]} />
          <Suspense fallback={null}>
            <CityWorld
              mode={mode}
              scenarioId={scenarioId}
              perspective={perspective}
              hazardLevel={hazardLevel}
              consequenceSeverity={consequenceSeverity}
              silenceActive={silenceActive}
              evacuatedCount={evacuatedCount}
              calm={calm}
              onReady={onReady}
            />
          </Suspense>
        </Canvas>
      </div>
    </SceneErrorBoundary>
  )
}
