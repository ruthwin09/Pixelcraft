import { Component, Suspense, useEffect, useMemo, useRef, type ReactNode } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer, OrbitControls } from '@react-three/drei'
import {
  CanvasTexture,
  PlaneGeometry,
  RepeatWrapping,
  SRGBColorSpace,
  Vector3,
  type Group,
  type Mesh,
  type MeshStandardMaterial,
  type PointLight,
} from 'three'
import { useCalm } from '../a11y/useCalm'
import { useSimStore, type CameraPerspective } from '../engine/store'
import { EarthquakeEffects3D, FireFlames3D } from './DisasterEffects3D'

interface Floor4Interior3DProps {
  phase: 'intro' | 'silence' | 'live' | 'report'
  scenarioId?: 'fire' | 'earthquake' | 'flood'
  cameraPerspective?: CameraPerspective
  hazardLevel: number
  activeDecisionId: string | null
  lastInitiativeTarget: string | null
  onHotspotActivate: (id: string) => void
}

const CAMERA_TARGETS: Record<string, { pos: [number, number, number]; look: [number, number, number] }> = {
  overview: { pos: [0.4, 7.2, 8.4], look: [0, 0.7, 0.1] },
  D1: { pos: [-2.8, 4.2, 5.4], look: [-2.2, 0.75, 1.3] },
  D2: { pos: [-2.4, 4.0, 1.8], look: [-2.6, 0.9, -2.4] },
  D3: { pos: [2.4, 3.6, 2.2], look: [3.2, 0.9, -2.2] },
  D4: { pos: [0.0, 3.4, 3.3], look: [-0.4, 0.9, 0.0] },
  D5: { pos: [0.6, 4.6, 5.1], look: [0.0, 0.8, 0.0] },
  D6: { pos: [-4.4, 4.2, 2.4], look: [-4.8, 0.8, -2.3] },
  D7: { pos: [3.4, 4.9, 6.1], look: [3.8, 0.8, 1.7] },
}

function createCarpetTexture(): CanvasTexture | null {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 128
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  ctx.fillStyle = '#E8E1D3'
  ctx.fillRect(0, 0, 128, 128)
  ctx.strokeStyle = '#DAD1BF'
  ctx.lineWidth = 2
  ctx.strokeRect(0, 0, 64, 64)
  ctx.strokeRect(64, 64, 64, 64)
  ctx.fillStyle = 'rgba(71,85,105,0.06)'
  for (let i = 0; i < 200; i += 1) {
    ctx.fillRect((i * 37) % 128, (i * 53) % 128, 2, 2)
  }
  const tex = new CanvasTexture(canvas)
  tex.wrapS = RepeatWrapping
  tex.wrapT = RepeatWrapping
  tex.repeat.set(11, 8)
  tex.colorSpace = SRGBColorSpace
  return tex
}

function createOakTexture(): CanvasTexture | null {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 64
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  ctx.fillStyle = '#DEC7AC'
  ctx.fillRect(0, 0, 128, 64)
  ctx.strokeStyle = 'rgba(120, 86, 54, 0.18)'
  ctx.lineWidth = 1.5
  for (let y = 4; y < 64; y += 7) {
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.bezierCurveTo(42, y + 2, 86, y - 2, 128, y + 1)
    ctx.stroke()
  }
  const tex = new CanvasTexture(canvas)
  tex.wrapS = RepeatWrapping
  tex.wrapT = RepeatWrapping
  tex.colorSpace = SRGBColorSpace
  return tex
}

function createMonitorTexture(): CanvasTexture | null {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 128
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  ctx.fillStyle = '#0F172A'
  ctx.fillRect(0, 0, 256, 128)
  ctx.fillStyle = '#1E293B'
  ctx.fillRect(8, 8, 62, 112)
  ctx.fillRect(78, 8, 170, 34)
  ctx.fillRect(78, 48, 82, 72)
  ctx.fillRect(166, 48, 82, 72)
  ctx.fillStyle = '#4A6FA5'
  ctx.fillRect(86, 16, 86, 8)
  ctx.fillStyle = '#38BDF8'
  ctx.fillRect(86, 62, 18, 44)
  ctx.fillRect(110, 74, 18, 32)
  ctx.fillRect(134, 56, 18, 50)
  ctx.fillStyle = '#94A3B8'
  ctx.fillRect(14, 18, 44, 6)
  ctx.fillRect(14, 32, 38, 5)
  ctx.fillRect(14, 44, 48, 5)
  const tex = new CanvasTexture(canvas)
  tex.colorSpace = SRGBColorSpace
  return tex
}

function createExitSignTexture(): CanvasTexture | null {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = 160
  canvas.height = 64
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  ctx.fillStyle = '#0F5132'
  ctx.fillRect(0, 0, 160, 64)
  ctx.strokeStyle = '#D1FAE5'
  ctx.lineWidth = 4
  ctx.strokeRect(4, 4, 152, 56)
  ctx.fillStyle = '#ECFDF5'
  ctx.font = 'bold 30px sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('EXIT', 80, 34)
  const tex = new CanvasTexture(canvas)
  tex.colorSpace = SRGBColorSpace
  return tex
}

function createWhiteboardTexture(): CanvasTexture | null {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 128
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  ctx.fillStyle = '#F8FAFC'
  ctx.fillRect(0, 0, 256, 128)
  ctx.fillStyle = '#FDE68A'
  ctx.fillRect(20, 22, 32, 32)
  ctx.fillStyle = '#BFDBFE'
  ctx.fillRect(62, 24, 34, 28)
  ctx.strokeStyle = '#475569'
  ctx.lineWidth = 2
  ctx.strokeRect(118, 22, 114, 72)
  ctx.beginPath()
  ctx.moveTo(130, 76)
  ctx.lineTo(160, 52)
  ctx.lineTo(192, 62)
  ctx.lineTo(222, 34)
  ctx.stroke()
  const tex = new CanvasTexture(canvas)
  tex.colorSpace = SRGBColorSpace
  return tex
}

function Workstation({
  position,
  oakTexture,
  monitorTexture,
  isUser = false,
  selected = false,
  onClick,
}: {
  position: [number, number, number]
  oakTexture: CanvasTexture | null
  monitorTexture: CanvasTexture | null
  isUser?: boolean
  selected?: boolean
  onClick?: () => void
}) {
  return (
    <group
      position={position}
      onClick={(e) => {
        if (onClick) {
          e.stopPropagation()
          onClick()
        }
      }}
    >
      {/* Oak desk surface + dark steel frame */}
      <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.6, 0.055, 0.82]} />
        <meshStandardMaterial
          color={selected ? '#DCE7F5' : '#EFE7D8'}
          map={selected ? undefined : oakTexture ?? undefined}
          roughness={0.5}
        />
      </mesh>
      <mesh position={[0, 0.92, -0.39]} castShadow>
        <boxGeometry args={[1.6, 0.36, 0.04]} />
        <meshStandardMaterial color="#7E8B9B" roughness={0.88} />
      </mesh>
      {[-0.72, 0.72].map((lx) => (
        <mesh key={lx} position={[lx, 0.36, 0]} castShadow>
          <boxGeometry args={[0.05, 0.72, 0.7]} />
          <meshStandardMaterial color="#475569" metalness={0.55} roughness={0.35} />
        </mesh>
      ))}
      {/* Monitor stand + bezel + screen */}
      <mesh position={[0, 0.82, -0.22]} castShadow>
        <boxGeometry args={[0.08, 0.16, 0.06]} />
        <meshStandardMaterial color="#334155" metalness={0.5} roughness={0.4} />
      </mesh>
      <mesh position={[0, 1.03, -0.2]} castShadow>
        <boxGeometry args={[0.7, 0.39, 0.032]} />
        <meshStandardMaterial color="#1E293B" roughness={0.3} metalness={0.25} />
      </mesh>
      <mesh position={[0, 1.03, -0.181]}>
        <planeGeometry args={[0.64, 0.33]} />
        <meshStandardMaterial
          map={monitorTexture ?? undefined}
          color={isUser ? '#E0EEFF' : '#CBD5E1'}
          emissive="#3B6EA5"
          emissiveIntensity={isUser ? 0.45 : 0.25}
          roughness={0.18}
        />
      </mesh>
      {/* Keyboard + notebook + ceramic mug + desk lamp */}
      <mesh position={[0, 0.755, 0.05]}>
        <boxGeometry args={[0.38, 0.014, 0.14]} />
        <meshStandardMaterial color="#1F2933" roughness={0.5} />
      </mesh>
      <mesh position={[0.46, 0.758, 0.08]} rotation={[0, 0.15, 0]}>
        <boxGeometry args={[0.18, 0.018, 0.24]} />
        <meshStandardMaterial color="#F8FAFC" roughness={0.8} />
      </mesh>
      <mesh position={[-0.52, 0.785, 0.1]} castShadow>
        <cylinderGeometry args={[0.04, 0.036, 0.085, 12]} />
        <meshStandardMaterial color={isUser ? '#4A6FA5' : '#D97757'} roughness={0.4} />
      </mesh>
      <group position={[-0.6, 0.75, -0.24]}>
        <mesh position={[0, 0.14, 0]} castShadow>
          <cylinderGeometry args={[0.014, 0.018, 0.28, 8]} />
          <meshStandardMaterial color="#334155" metalness={0.6} roughness={0.3} />
        </mesh>
        <mesh position={[0.06, 0.28, 0.04]} rotation={[0.3, 0, -0.4]}>
          <coneGeometry args={[0.075, 0.11, 12]} />
          <meshStandardMaterial color="#475569" roughness={0.4} />
        </mesh>
      </group>
      {/* Ergonomic task chair pushed back slightly */}
      <mesh position={[0, 0.08, 0.62]} castShadow>
        <cylinderGeometry args={[0.25, 0.28, 0.035, 12]} />
        <meshStandardMaterial color="#334155" metalness={0.5} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.27, 0.62]} castShadow>
        <cylinderGeometry args={[0.032, 0.032, 0.34, 10]} />
        <meshStandardMaterial color="#475569" metalness={0.6} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.45, 0.6]} castShadow>
        <boxGeometry args={[0.44, 0.065, 0.42]} />
        <meshStandardMaterial color={isUser ? '#4A6FA5' : '#475569'} roughness={0.78} />
      </mesh>
      <mesh position={[0, 0.8, 0.79]} castShadow>
        <boxGeometry args={[0.42, 0.54, 0.055]} />
        <meshStandardMaterial color={isUser ? '#4A6FA5' : '#334155'} roughness={0.78} />
      </mesh>
    </group>
  )
}

function OfficePlant({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.24, 0]} castShadow>
        <cylinderGeometry args={[0.21, 0.16, 0.48, 14]} />
        <meshStandardMaterial color="#D6CFC2" roughness={0.68} />
      </mesh>
      {[
        [0, 0.62, 0, 0.22],
        [0.14, 0.74, 0.08, 0.17],
        [-0.14, 0.7, -0.06, 0.18],
        [0.04, 0.86, -0.1, 0.15],
      ].map(([x, y, z, r], i) => (
        <mesh key={i} position={[x, y, z]} castShadow>
          <dodecahedronGeometry args={[r, 1]} />
          <meshStandardMaterial color={i % 2 === 0 ? '#4B785A' : '#5D8A6B'} roughness={0.78} />
        </mesh>
      ))}
    </group>
  )
}

interface OccupantSpec {
  id: string
  deskPos: [number, number, number]
  deskYaw: number
  exitTarget: [number, number, number]
  shirtColor: string
  pantsColor: string
  skinColor: string
  hairColor: string
  hasHeadphones?: boolean
  seedOffset: number
}

const OCCUPANTS: OccupantSpec[] = [
  {
    id: 'priya',
    deskPos: [-1.4, 0, 2.58],
    deskYaw: Math.PI,
    exitTarget: [-4.6, 0, -1.9],
    shirtColor: '#4A6FA5',
    pantsColor: '#1E293B',
    skinColor: '#C98E6B',
    hairColor: '#1C1917',
    seedOffset: 0.2,
  },
  {
    id: 'meera',
    deskPos: [0.8, 0, 2.58],
    deskYaw: Math.PI,
    exitTarget: [4.0, 0, 1.65],
    shirtColor: '#3B6E6C',
    pantsColor: '#334155',
    skinColor: '#D49B78',
    hairColor: '#292524',
    seedOffset: 1.5,
  },
  {
    id: 'dev',
    deskPos: [2.5, 0, 0.85],
    deskYaw: -Math.PI * 0.7,
    exitTarget: [-4.5, 0, -2.1],
    shirtColor: '#475569',
    pantsColor: '#0F172A',
    skinColor: '#C68964',
    hairColor: '#1F2937',
    seedOffset: 2.3,
  },
  {
    id: 'haris',
    deskPos: [3.6, 0, -1.98],
    deskYaw: Math.PI,
    exitTarget: [4.25, 0, 1.75],
    shirtColor: '#6C6458',
    pantsColor: '#1E293B',
    skinColor: '#D6A07B',
    hairColor: '#27272A',
    hasHeadphones: true,
    seedOffset: 3.1,
  },
  {
    id: 'ananya',
    deskPos: [-3.5, 0, 0.3],
    deskYaw: Math.PI * 0.5,
    exitTarget: [4.1, 0, 1.5],
    shirtColor: '#A15C4A',
    pantsColor: '#27303F',
    skinColor: '#CE926D',
    hairColor: '#18181B',
    seedOffset: 4.0,
  },
  {
    id: 'rohan',
    deskPos: [1.35, 0, -0.4],
    deskYaw: Math.PI * 0.2,
    exitTarget: [-4.65, 0, -1.75],
    shirtColor: '#355070',
    pantsColor: '#1E293B',
    skinColor: '#BE815D',
    hairColor: '#111827',
    seedOffset: 5.1,
  },
]

function ArticulatedOccupant({ spec, calm }: { spec: OccupantSpec; calm: boolean }) {
  const rootRef = useRef<Group | null>(null)
  const bodyRef = useRef<Group | null>(null)
  const headRef = useRef<Group | null>(null)
  const leftArmRef = useRef<Group | null>(null)
  const rightArmRef = useRef<Group | null>(null)
  const leftLegRef = useRef<Group | null>(null)
  const rightLegRef = useRef<Group | null>(null)
  const posRef = useRef(new Vector3(...spec.deskPos))

  useFrame((state, delta) => {
    if (!rootRef.current || !bodyRef.current || !headRef.current) return
    const sim = useSimStore.getState()
    const isSilence = sim.phase === 'silence'
    const t = state.clock.getElapsedTime() + spec.seedOffset

    if (isSilence || calm) {
      // Calm seated posture at workstation
      posRef.current.set(...spec.deskPos)
      rootRef.current.position.copy(posRef.current)
      rootRef.current.rotation.y = spec.deskYaw
      bodyRef.current.position.y = -0.18
      bodyRef.current.rotation.x = 0.04
      headRef.current.rotation.set(0.05, calm ? 0 : Math.sin(t * 0.7) * 0.14, 0)
      if (leftArmRef.current) leftArmRef.current.rotation.set(-0.85, 0, 0.08)
      if (rightArmRef.current) rightArmRef.current.rotation.set(-0.85, 0, -0.08)
      if (leftLegRef.current) leftLegRef.current.rotation.set(-1.15, 0, 0)
      if (rightLegRef.current) rightLegRef.current.rotation.set(-1.15, 0, 0)
      return
    }

    const panicLevel = sim.floorPanicLevel
    const outcome = sim.lastOutcome
    const alertedEarly = sim.hidden.alerted.length > 0 || sim.hidden.checkedDoor
    const usedLift = sim.hidden.usedLift
    const wentBack = sim.hidden.wentBackForItems
    const stayedPut = sim.hidden.followedFalseAuthority > 0
    const isPanic = panicLevel >= 0.42 || outcome?.severity === 'critical'

    // Determine target waypoint & movement speed per occupant
    let targetX = spec.deskPos[0]
    let targetZ = spec.deskPos[2]
    let speed = 0
    let panicking = false

    const timeSinceStart = sim.elapsedMs - 15_000
    if (spec.id === 'haris') {
      if (sim.hidden.harisStatus === 'told') {
        targetX = spec.exitTarget[0]
        targetZ = spec.exitTarget[2]
        speed = isPanic ? 2.2 : 1.15
        panicking = isPanic
      } else if (panicLevel >= 0.72) {
        targetX = spec.exitTarget[0]
        targetZ = spec.exitTarget[2]
        speed = 2.4
        panicking = true
      }
    } else if (spec.id === 'dev' || spec.id === 'rohan') {
      if (usedLift) {
        // Sprint toward Lift Lobby (-2.2, -1.75), then recoil toward West Stairwell
        const phaseWave = Math.floor((t * 0.45) % 2)
        if (phaseWave === 0) {
          targetX = -2.15 + (spec.id === 'rohan' ? 0.55 : -0.35)
          targetZ = -1.65
        } else {
          targetX = spec.exitTarget[0]
          targetZ = spec.exitTarget[2]
        }
        speed = 2.65
        panicking = true
      } else if (isPanic || sim.hazardLevel >= 0.48) {
        targetX = spec.exitTarget[0]
        targetZ = spec.exitTarget[2]
        speed = isPanic ? 2.45 : 1.2
        panicking = isPanic
      }
    } else if (spec.id === 'ananya' && wentBack) {
      // Doubles back toward desks before bolting for exit
      const cycle = Math.floor((t * 0.4) % 2)
      targetX = cycle === 0 ? -1.4 : spec.exitTarget[0]
      targetZ = cycle === 0 ? 2.1 : spec.exitTarget[2]
      speed = 2.55
      panicking = true
    } else if (stayedPut && timeSinceStart < 28_000 && !isPanic) {
      // Hesitant by desk
      targetX = spec.deskPos[0]
      targetZ = spec.deskPos[2]
      speed = 0
    } else if (isPanic || alertedEarly || sim.hazardLevel >= 0.34) {
      targetX = spec.exitTarget[0]
      targetZ = spec.exitTarget[2]
      speed = isPanic ? 2.6 : 1.15
      panicking = isPanic
    }

    // Move along floor toward target (via corridor z=-0.3 midpoint if crossing far)
    const dx = targetX - posRef.current.x
    const dz = targetZ - posRef.current.z
    const dist = Math.hypot(dx, dz)

    if (speed > 0 && dist > 0.25) {
      const step = Math.min(dist, speed * delta)
      posRef.current.x += (dx / dist) * step
      posRef.current.z += (dz / dist) * step
      const desiredYaw = Math.atan2(dx, dz)
      rootRef.current.rotation.y = desiredYaw
    } else if (panicking) {
      // Look nervously left/right near exit/lift lock
      rootRef.current.rotation.y = spec.deskYaw + Math.sin(t * 4.5) * 0.65
    }

    rootRef.current.position.copy(posRef.current)
    const isMoving = speed > 0 && dist > 0.25
    const strideFreq = panicking ? 12.5 : 5.2
    const strideAmp = !isMoving ? 0 : panicking ? 0.72 : 0.42
    const stride = isMoving ? Math.sin(t * strideFreq) * strideAmp : 0
    const bounce = isMoving && panicking ? Math.abs(Math.sin(t * strideFreq)) * 0.06 : 0

    // Stand upright (y offset 0) vs seated (-0.18)
    const standing = isMoving || panicking || alertedEarly || sim.hazardLevel > 0.26
    bodyRef.current.position.y = (standing ? 0 : -0.18) + bounce
    bodyRef.current.rotation.x = panicking && isMoving ? 0.24 : standing ? 0.03 : 0.05
    headRef.current.rotation.set(
      panicking ? -0.06 : 0.03,
      panicking ? Math.sin(t * 6.5) * 0.4 : Math.sin(t * 1.1) * 0.16,
      0,
    )

    if (leftArmRef.current && rightArmRef.current) {
      if (panicking && !isMoving) {
        // Arms raised waving urgently at lift/exit
        leftArmRef.current.rotation.set(-2.35 + Math.sin(t * 9) * 0.45, 0, -0.35)
        rightArmRef.current.rotation.set(-2.35 - Math.sin(t * 9) * 0.45, 0, 0.35)
      } else if (panicking && isMoving) {
        // Sprinting arms pumping fast
        leftArmRef.current.rotation.set(stride * 1.1 - 0.55, 0, -0.18)
        rightArmRef.current.rotation.set(-stride * 1.1 - 0.55, 0, 0.18)
      } else if (isMoving) {
        leftArmRef.current.rotation.set(stride * 0.55, 0, -0.08)
        rightArmRef.current.rotation.set(-stride * 0.55, 0, 0.08)
      } else {
        leftArmRef.current.rotation.set(-0.7, 0, 0.08)
        rightArmRef.current.rotation.set(-0.7, 0, -0.08)
      }
    }

    if (leftLegRef.current && rightLegRef.current) {
      if (standing) {
        leftLegRef.current.rotation.set(-stride, 0, 0)
        rightLegRef.current.rotation.set(stride, 0, 0)
      } else {
        leftLegRef.current.rotation.set(-1.15, 0, 0)
        rightLegRef.current.rotation.set(-1.15, 0, 0)
      }
    }
  })

  return (
    <group ref={rootRef} position={spec.deskPos} rotation={[0, spec.deskYaw, 0]}>
      <group ref={bodyRef}>
        {/* Hips */}
        <mesh position={[0, 0.78, 0]} castShadow>
          <boxGeometry args={[0.3, 0.14, 0.18]} />
          <meshStandardMaterial color={spec.pantsColor} roughness={0.72} />
        </mesh>
        {/* Torso */}
        <mesh position={[0, 1.06, 0]} castShadow>
          <boxGeometry args={[0.34, 0.44, 0.2]} />
          <meshStandardMaterial color={spec.shirtColor} roughness={0.62} />
        </mesh>
        {/* Head + Hair */}
        <group ref={headRef} position={[0, 1.38, 0]}>
          <mesh position={[0, -0.08, 0]}>
            <cylinderGeometry args={[0.045, 0.052, 0.1, 8]} />
            <meshStandardMaterial color={spec.skinColor} roughness={0.55} />
          </mesh>
          <mesh position={[0, 0.03, 0]} castShadow>
            <sphereGeometry args={[0.11, 14, 14]} />
            <meshStandardMaterial color={spec.skinColor} roughness={0.55} />
          </mesh>
          <mesh position={[0, 0.075, -0.015]} castShadow>
            <sphereGeometry args={[0.114, 12, 12, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
            <meshStandardMaterial color={spec.hairColor} roughness={0.75} />
          </mesh>
          {spec.hasHeadphones && (
            <mesh position={[0, 0.06, 0]} rotation={[0, 0, Math.PI / 2]}>
              <torusGeometry args={[0.125, 0.022, 8, 16, Math.PI]} />
              <meshStandardMaterial color="#111827" metalness={0.35} roughness={0.35} />
            </mesh>
          )}
        </group>
        {/* Left & Right Articulated Arms */}
        <group ref={leftArmRef} position={[0.21, 1.24, 0]}>
          <mesh position={[0, -0.18, 0]} castShadow>
            <capsuleGeometry args={[0.048, 0.3, 4, 8]} />
            <meshStandardMaterial color={spec.shirtColor} roughness={0.65} />
          </mesh>
          <mesh position={[0, -0.38, 0]}>
            <sphereGeometry args={[0.045, 8, 8]} />
            <meshStandardMaterial color={spec.skinColor} roughness={0.55} />
          </mesh>
        </group>
        <group ref={rightArmRef} position={[-0.21, 1.24, 0]}>
          <mesh position={[0, -0.18, 0]} castShadow>
            <capsuleGeometry args={[0.048, 0.3, 4, 8]} />
            <meshStandardMaterial color={spec.shirtColor} roughness={0.65} />
          </mesh>
          <mesh position={[0, -0.38, 0]}>
            <sphereGeometry args={[0.045, 8, 8]} />
            <meshStandardMaterial color={spec.skinColor} roughness={0.55} />
          </mesh>
        </group>
        {/* Left & Right Articulated Legs */}
        <group ref={leftLegRef} position={[0.09, 0.72, 0]}>
          <mesh position={[0, -0.32, 0]} castShadow>
            <capsuleGeometry args={[0.062, 0.52, 4, 8]} />
            <meshStandardMaterial color={spec.pantsColor} roughness={0.75} />
          </mesh>
          <mesh position={[0, -0.68, 0.03]}>
            <boxGeometry args={[0.09, 0.06, 0.16]} />
            <meshStandardMaterial color="#1F2933" roughness={0.45} />
          </mesh>
        </group>
        <group ref={rightLegRef} position={[-0.09, 0.72, 0]}>
          <mesh position={[0, -0.32, 0]} castShadow>
            <capsuleGeometry args={[0.062, 0.52, 4, 8]} />
            <meshStandardMaterial color={spec.pantsColor} roughness={0.75} />
          </mesh>
          <mesh position={[0, -0.68, 0.03]}>
            <boxGeometry args={[0.09, 0.06, 0.16]} />
            <meshStandardMaterial color="#1F2933" roughness={0.45} />
          </mesh>
        </group>
      </group>
    </group>
  )
}

function InteriorCameraRig({
  activeDecisionId,
  cameraPerspective,
  silenceActive,
  calm,
}: {
  activeDecisionId: string | null
  cameraPerspective: CameraPerspective
  silenceActive: boolean
  calm: boolean
}) {
  const { camera } = useThree()
  const targetPos = useRef(new Vector3(...CAMERA_TARGETS.overview.pos))
  const targetLook = useRef(new Vector3(...CAMERA_TARGETS.overview.look))
  const currentLook = useRef(new Vector3(...CAMERA_TARGETS.overview.look))

  useEffect(() => {
    let cfg = CAMERA_TARGETS.overview
    if (!silenceActive) {
      if (cameraPerspective === '1st') {
        const lookMap: Record<string, [number, number, number]> = {
          D2: [-2.2, 1.25, -2.5],
          D3: [3.4, 1.3, -2.2],
          D4: [-0.35, 1.25, 0.3],
          D6: [-4.6, 1.2, -2.3],
        }
        cfg = {
          pos: [-3.55, 1.5, 2.25],
          look: (activeDecisionId && lookMap[activeDecisionId]) || [0.4, 1.25, -0.8],
        }
      } else if (cameraPerspective === '2nd') {
        cfg = {
          pos: [-1.05, 1.56, 0.45],
          look: [-2.7, 1.05, 2.05],
        }
      } else if (activeDecisionId && CAMERA_TARGETS[activeDecisionId]) {
        cfg = CAMERA_TARGETS[activeDecisionId]
      }
    }

    targetPos.current.set(...cfg.pos)
    targetLook.current.set(...cfg.look)
    if (calm) {
      camera.position.set(...cfg.pos)
      camera.lookAt(...cfg.look)
    }
  }, [activeDecisionId, cameraPerspective, silenceActive, calm, camera])

  useFrame((_, delta) => {
    if (calm) return
    const alpha = Math.min(1, delta * 3.0)
    camera.position.lerp(targetPos.current, alpha)
    currentLook.current.lerp(targetLook.current, alpha)
    camera.lookAt(currentLook.current)
  })

  return null
}

function InteriorWaterRipple({
  hazardLevel,
  calm,
  silenceActive,
}: {
  hazardLevel: number
  calm: boolean
  silenceActive: boolean
}) {
  const meshRef = useRef<Mesh | null>(null)
  const geo = useMemo(() => new PlaneGeometry(12.2, 8.3, 28, 20), [])
  const basePos = useMemo(() => new Float32Array(geo.attributes.position.array), [geo])

  useEffect(() => () => geo.dispose(), [geo])

  useFrame((state) => {
    if (!meshRef.current || silenceActive) return
    const { floorPanicLevel, hidden } = useSimStore.getState()
    const levelBoost = hidden.usedLift ? 0.16 : 0
    const surgeH = Math.max(0.02, 0.04 + hazardLevel * 0.46 + floorPanicLevel * 0.18 + levelBoost)
    meshRef.current.position.y = surgeH
    if (calm) return
    const t = state.clock.getElapsedTime()
    const attr = geo.attributes.position
    for (let i = 0; i < attr.count; i += 1) {
      const bx = basePos[i * 3]
      const by = basePos[i * 3 + 1]
      attr.setZ(i, Math.sin(bx * 1.4 + t * 2.2) * 0.025 + Math.cos(by * 1.8 - t * 1.7) * 0.02)
    }
    attr.needsUpdate = true
  })

  if (silenceActive || hazardLevel < 0.12) return null

  return (
    <mesh ref={meshRef} geometry={geo} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}>
      <meshPhysicalMaterial
        color="#2B7FA8"
        transparent
        opacity={0.54}
        roughness={0.08}
        metalness={0.1}
      />
    </mesh>
  )
}

function InteriorSceneWorld({
  phase,
  scenarioId = 'fire',
  cameraPerspective = '3rd',
  hazardLevel,
  activeDecisionId,
  lastInitiativeTarget,
  onHotspotActivate,
  calm,
}: Floor4Interior3DProps & { calm: boolean }) {
  const isSilence = phase === 'silence'
  const floorGroupRef = useRef<Group | null>(null)
  const doorRef = useRef<Group | null>(null)
  const beaconMatRef = useRef<MeshStandardMaterial | null>(null)
  const beaconLightRef = useRef<PointLight | null>(null)
  const liftBeaconRef = useRef<MeshStandardMaterial | null>(null)
  const extWaterRef = useRef<Mesh | null>(null)

  const carpetTex = useMemo(() => createCarpetTexture(), [])
  const oakTex = useMemo(() => createOakTexture(), [])
  const monitorTex = useMemo(() => createMonitorTexture(), [])
  const exitTex = useMemo(() => createExitSignTexture(), [])
  const whiteboardTex = useMemo(() => createWhiteboardTexture(), [])

  useEffect(() => {
    return () => {
      carpetTex?.dispose()
      oakTex?.dispose()
      monitorTex?.dispose()
      exitTex?.dispose()
      whiteboardTex?.dispose()
    }
  }, [carpetTex, oakTex, monitorTex, exitTex, whiteboardTex])

  useFrame((state, delta) => {
    const sim = useSimStore.getState()
    if (doorRef.current) {
      const targetRot = lastInitiativeTarget === 'corridor-door' ? -Math.PI / 3.2 : 0
      doorRef.current.rotation.y += (targetRot - doorRef.current.rotation.y) * Math.min(1, delta * 6)
    }

    const activePanic = isSilence ? 0 : sim.floorPanicLevel
    const t = state.clock.getElapsedTime()

    // Safe slow <= 0.5 Hz ceiling beacon indicator during active panic/hazard
    if (beaconMatRef.current && beaconLightRef.current) {
      if (!isSilence && (activePanic >= 0.38 || hazardLevel >= 0.45)) {
        const pulse = calm ? 0.7 : 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * 2.8))
        beaconMatRef.current.emissiveIntensity = pulse * 1.4
        beaconLightRef.current.intensity = pulse * 1.2
      } else {
        beaconMatRef.current.emissiveIntensity = 0.08
        beaconLightRef.current.intensity = 0
      }
    }

    if (liftBeaconRef.current) {
      liftBeaconRef.current.color.set(sim.hidden.usedLift ? '#DC2626' : '#475569')
      liftBeaconRef.current.emissive.set(sim.hidden.usedLift ? '#DC2626' : '#000000')
      liftBeaconRef.current.emissiveIntensity = sim.hidden.usedLift ? 1.1 : 0
    }

    if (extWaterRef.current && scenarioId === 'flood' && !isSilence) {
      const extH = 0.35 + hazardLevel * 1.55 + activePanic * 0.45
      extWaterRef.current.position.y = extH * 0.5
      extWaterRef.current.scale.y = extH
    }

    if (calm || isSilence || !floorGroupRef.current) return
    if (scenarioId === 'earthquake') {
      const amp = 0.022 * Math.max(hazardLevel, activePanic)
      floorGroupRef.current.position.x = Math.sin(t * 17) * amp
      floorGroupRef.current.position.z = Math.cos(t * 14) * amp * 0.65
    } else {
      floorGroupRef.current.position.set(0, 0, 0)
    }
  })

  const hazeStrength = isSilence ? 0 : Math.max(0, Math.min(1, (hazardLevel - 0.14) / 0.8))

  return (
    <>
      <InteriorCameraRig
        activeDecisionId={activeDecisionId}
        cameraPerspective={cameraPerspective}
        silenceActive={isSilence}
        calm={calm}
      />

      <Environment resolution={64}>
        <Lightformer form="rect" intensity={1.35} position={[0, 8, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[14, 10, 1]} color="#FFFDF9" />
        <Lightformer form="rect" intensity={0.85} position={[-8, 3, 4]} rotation={[0, Math.PI / 2, 0]} scale={[8, 4, 1]} color="#E6F0FA" />
        <Lightformer form="rect" intensity={0.75} position={[8, 3, -2]} rotation={[0, -Math.PI / 2, 0]} scale={[8, 4, 1]} color="#FFF3DF" />
      </Environment>

      <hemisphereLight args={['#FAF6EE', '#78716C', 0.9]} />
      <directionalLight
        position={[6, 11, 5]}
        intensity={1.4}
        color="#FFF9ED"
        castShadow
        shadow-mapSize-width={512}
        shadow-mapSize-height={512}
      />
      <pointLight ref={beaconLightRef} position={[0, 2.25, -0.3]} color="#EF4444" intensity={0} distance={9} />

      <group ref={floorGroupRef}>
        {/* Carpet-tiled Floor 4 slab */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
          <planeGeometry args={[12.5, 8.6]} />
          <meshStandardMaterial color="#E8E1D3" map={carpetTex ?? undefined} roughness={0.9} />
        </mesh>

        {/* Main polished stone corridor strip + dark skirting */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, -0.3]} receiveShadow>
          <planeGeometry args={[12.1, 1.48]} />
          <meshStandardMaterial color="#D8D0C0" roughness={0.38} metalness={0.08} />
        </mesh>

        {/* North Glass Curtain Wall overlooking exterior */}
        <group position={[0, 1.15, -4.22]}>
          <mesh position={[0, -0.98, 0]} castShadow receiveShadow>
            <boxGeometry args={[12.4, 0.34, 0.16]} />
            <meshStandardMaterial color="#CBD5E1" roughness={0.6} />
          </mesh>
          <mesh position={[0, 0.12, 0]}>
            <boxGeometry args={[12.3, 1.88, 0.05]} />
            <meshPhysicalMaterial color="#CBE4F5" transparent opacity={0.28} roughness={0.06} metalness={0.08} />
          </mesh>
          {[-5.5, -2.8, 0, 2.8, 5.5].map((mx) => (
            <mesh key={mx} position={[mx, 0.12, 0]}>
              <boxGeometry args={[0.07, 2.25, 0.1]} />
              <meshStandardMaterial color="#475569" metalness={0.65} roughness={0.3} />
            </mesh>
          ))}
        </group>

        {/* Exterior Tsunami Surge visible directly through North Curtain Wall */}
        {scenarioId === 'flood' && !isSilence && (
          <mesh ref={extWaterRef} position={[0, 0.5, -4.95]}>
            <boxGeometry args={[14.0, 1.0, 1.1]} />
            <meshPhysicalMaterial color="#1D6F96" transparent opacity={0.78} roughness={0.12} />
          </mesh>
        )}

        {/* West & East perimeter plaster walls with dark aluminum skirting */}
        <mesh position={[-6.12, 1.15, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.16, 2.3, 8.5]} />
          <meshStandardMaterial color="#D8DEE6" roughness={0.8} />
        </mesh>
        <mesh position={[-6.02, 0.07, 0]}>
          <boxGeometry args={[0.04, 0.14, 8.4]} />
          <meshStandardMaterial color="#334155" metalness={0.5} roughness={0.4} />
        </mesh>
        <mesh position={[6.12, 1.15, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.16, 2.3, 8.5]} />
          <meshStandardMaterial color="#D8DEE6" roughness={0.8} />
        </mesh>
        <mesh position={[6.02, 0.07, 0]}>
          <boxGeometry args={[0.04, 0.14, 8.4]} />
          <meshStandardMaterial color="#334155" metalness={0.5} roughness={0.4} />
        </mesh>

        {/* Architectural ceiling beams + linear LED troffers + corridor emergency beacon (y = 2.48) */}
        {[-3.2, 0, 3.2].map((bx) => (
          <group key={bx} position={[bx, 2.48, -0.3]}>
            <mesh castShadow>
              <boxGeometry args={[0.18, 0.12, 8.2]} />
              <meshStandardMaterial color="#CBD5E1" roughness={0.6} />
            </mesh>
            <mesh position={[0, -0.07, 0]}>
              <boxGeometry args={[0.09, 0.02, 5.2]} />
              <meshStandardMaterial color="#FFFDF9" emissive="#FFFDF9" emissiveIntensity={0.65} />
            </mesh>
          </group>
        ))}
        <mesh position={[0, 2.38, -0.3]}>
          <cylinderGeometry args={[0.08, 0.08, 0.06, 12]} />
          <meshStandardMaterial ref={beaconMatRef} color="#EF4444" emissive="#EF4444" emissiveIntensity={0.08} />
        </mesh>

        {/* Service shaft (top center) with recessed louver vent */}
        <group position={[0, 1.05, -3.45]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[1.45, 2.1, 1.1]} />
            <meshStandardMaterial color="#94A3B8" roughness={0.62} />
          </mesh>
          <mesh position={[0, 0.4, 0.56]}>
            <boxGeometry args={[0.85, 0.48, 0.04]} />
            <meshStandardMaterial color="#475569" metalness={0.45} roughness={0.4} />
          </mesh>
        </group>

        {/* Room 4B (Haris) with glass partition & schematic whiteboard */}
        <group
          position={[3.6, 0, -2.55]}
          onClick={(e) => {
            e.stopPropagation()
            onHotspotActivate('haris-room')
          }}
        >
          <mesh position={[0, 1.08, 1.35]}>
            <boxGeometry args={[3.4, 2.16, 0.05]} />
            <meshPhysicalMaterial color="#D0E8F8" transparent opacity={0.3} roughness={0.08} metalness={0.06} />
          </mesh>
          {[-1.68, 0, 1.68].map((mx) => (
            <mesh key={mx} position={[mx, 1.08, 1.35]}>
              <boxGeometry args={[0.055, 2.18, 0.085]} />
              <meshStandardMaterial color="#475569" metalness={0.62} roughness={0.35} />
            </mesh>
          ))}
          <mesh position={[1.45, 1.25, 0]} rotation={[0, -Math.PI / 2, 0]}>
            <planeGeometry args={[1.55, 0.78]} />
            <meshStandardMaterial map={whiteboardTex ?? undefined} roughness={0.25} />
          </mesh>
          <Workstation
            position={[0, 0, 0]}
            oakTexture={oakTex}
            monitorTexture={monitorTex}
            selected={lastInitiativeTarget === 'haris-room'}
          />
        </group>

        {/* West Stairwell with architectural steps, handrail & illuminated EXIT sign */}
        <group
          position={[-4.8, 0, -2.55]}
          onClick={(e) => {
            e.stopPropagation()
            onHotspotActivate('stairwell')
          }}
        >
          <mesh position={[0, 0.02, 0]} receiveShadow>
            <boxGeometry args={[2.1, 0.04, 2.5]} />
            <meshStandardMaterial color={lastInitiativeTarget === 'stairwell' ? '#DCE7F5' : '#EBF2FA'} />
          </mesh>
          {[0, 1, 2, 3, 4].map((step) => (
            <mesh key={step} position={[0, 0.14 + step * 0.2, -0.7 + step * 0.34]} castShadow>
              <boxGeometry args={[1.5, 0.16, 0.34]} />
              <meshStandardMaterial color="#4A6FA5" roughness={0.55} />
            </mesh>
          ))}
          <mesh position={[0.7, 1.0, 0]} rotation={[0.48, 0, 0]}>
            <cylinderGeometry args={[0.025, 0.025, 1.8, 8]} />
            <meshStandardMaterial color="#94A3B8" metalness={0.75} roughness={0.25} />
          </mesh>
          <mesh position={[0, 2.15, 1.15]}>
            <boxGeometry args={[0.62, 0.24, 0.06]} />
            <meshStandardMaterial map={exitTex ?? undefined} emissive="#22C55E" emissiveIntensity={0.45} />
          </mesh>
        </group>

        {/* Passenger Lifts A & B with brushed steel doors & lockout status indicator */}
        <group
          position={[-2.2, 0, -2.7]}
          onClick={(e) => {
            e.stopPropagation()
            onHotspotActivate('lift')
          }}
        >
          <mesh position={[0, 1.08, 0]} castShadow>
            <boxGeometry args={[2.2, 2.16, 1.4]} />
            <meshStandardMaterial color={lastInitiativeTarget === 'lift' ? '#CBD5E1' : '#E2E8F0'} roughness={0.45} />
          </mesh>
          {[-0.5, 0.5].map((lx) => (
            <mesh key={lx} position={[lx, 0.95, 0.72]}>
              <boxGeometry args={[0.72, 1.75, 0.05]} />
              <meshStandardMaterial color="#94A3B8" metalness={0.72} roughness={0.25} />
            </mesh>
          ))}
          <mesh position={[0, 1.96, 0.73]}>
            <boxGeometry args={[0.38, 0.12, 0.05]} />
            <meshStandardMaterial ref={liftBeaconRef} color="#475569" roughness={0.35} />
          </mesh>
        </group>

        {/* Corridor Fire Door (swings smoothly on click) + frame */}
        <group
          position={[-0.92, 0, 0.42]}
          onClick={(e) => {
            e.stopPropagation()
            onHotspotActivate('corridor-door')
          }}
        >
          <group ref={doorRef}>
            <mesh position={[0.57, 1.02, 0]} castShadow>
              <boxGeometry args={[1.15, 2.0, 0.1]} />
              <meshStandardMaterial color={lastInitiativeTarget === 'corridor-door' ? '#4A6FA5' : '#94A3B8'} roughness={0.38} />
            </mesh>
            <mesh position={[0.79, 1.34, 0.06]}>
              <planeGeometry args={[0.24, 0.56]} />
              <meshPhysicalMaterial color="#BAE6FD" transparent opacity={0.55} roughness={0.1} />
            </mesh>
            <mesh position={[0.57, 0.96, 0.07]}>
              <boxGeometry args={[0.8, 0.06, 0.04]} />
              <meshStandardMaterial color="#CBD5E1" metalness={0.7} roughness={0.25} />
            </mesh>
          </group>
        </group>

        {/* Manual Alarm Pull Station & Fire Extinguisher */}
        <group
          position={[1.35, 1.15, 0.42]}
          onClick={(e) => {
            e.stopPropagation()
            onHotspotActivate('alarm-pull')
          }}
        >
          <mesh castShadow>
            <boxGeometry args={[0.24, 0.32, 0.08]} />
            <meshStandardMaterial color={lastInitiativeTarget === 'alarm-pull' ? '#4A6FA5' : '#C94A4A'} />
          </mesh>
          <mesh position={[0.42, -0.65, 0]} castShadow>
            <cylinderGeometry args={[0.075, 0.075, 0.48, 10]} />
            <meshStandardMaterial color="#B91C1C" metalness={0.35} roughness={0.35} />
          </mesh>
        </group>

        {/* Open-plan Workstations */}
        <Workstation
          position={[-3.6, 0, 2.0]}
          oakTexture={oakTex}
          monitorTexture={monitorTex}
          isUser
          selected={lastInitiativeTarget === 'user-desk'}
          onClick={() => onHotspotActivate('user-desk')}
        />
        <Workstation
          position={[-1.4, 0, 2.0]}
          oakTexture={oakTex}
          monitorTexture={monitorTex}
          selected={lastInitiativeTarget === 'colleague-desk'}
          onClick={() => onHotspotActivate('colleague-desk')}
        />
        <Workstation position={[0.8, 0, 2.0]} oakTexture={oakTex} monitorTexture={monitorTex} />
        <Workstation position={[2.45, 0, 1.25]} oakTexture={oakTex} monitorTexture={monitorTex} />

        {/* 6 Realistic Articulated Occupants responding dynamically to consequences */}
        {OCCUPANTS.map((spec) => (
          <ArticulatedOccupant key={spec.id} spec={spec} calm={calm} />
        ))}

        <OfficePlant position={[-5.45, 0, 3.4]} />
        <OfficePlant position={[2.25, 0, 3.4]} />
        <OfficePlant position={[5.2, 0, -1.35]} />

        {/* East Alternate Exit + illuminated EXIT sign */}
        <group
          position={[4.2, 0, 2.1]}
          onClick={(e) => {
            e.stopPropagation()
            onHotspotActivate('other-exit')
          }}
        >
          <mesh position={[0, 0.02, 0]} receiveShadow>
            <boxGeometry args={[2.5, 0.04, 2.8]} />
            <meshStandardMaterial color={lastInitiativeTarget === 'other-exit' ? '#DCE7F5' : '#EBF2FA'} />
          </mesh>
          {[0, 1, 2, 3, 4].map((step) => (
            <mesh key={step} position={[0, 0.14 + step * 0.2, -0.7 + step * 0.35]} castShadow>
              <boxGeometry args={[1.6, 0.16, 0.34]} />
              <meshStandardMaterial color="#4A6FA5" roughness={0.55} />
            </mesh>
          ))}
          <mesh position={[0, 2.05, -1.1]}>
            <boxGeometry args={[0.62, 0.24, 0.06]} />
            <meshStandardMaterial map={exitTex ?? undefined} emissive="#22C55E" emissiveIntensity={0.45} />
          </mesh>
        </group>

        {/* Earthquake wall cracks & fallen ceiling debris when hazard/panic rises */}
        {scenarioId === 'earthquake' && !isSilence && (
          <EarthquakeEffects3D
            mode="interior"
            severity={Math.max(hazardLevel, hazeStrength)}
            calm={calm}
          />
        )}

        {/* Fire corridor smoke bank, realistic flames & service shaft embers */}
        {scenarioId === 'fire' && !isSilence && (
          <>
            <FireFlames3D
              position={[0, 0.2, -2.72]}
              scale={0.95}
              intensity={0.45 + hazeStrength * 1.1}
              calm={calm}
            />
            {hazeStrength > 0.25 && (
              <FireFlames3D
                position={[-0.35, 0.05, 0.28]}
                scale={0.65}
                intensity={hazeStrength * 0.9}
                calm={calm}
              />
            )}
            <group position={[0, 1.55, -0.8]}>
              {[0, 1, 2, 3].map((i) => (
                <mesh key={i} position={[i * 0.7 - 1.0, i * 0.16, 0]} rotation={[-Math.PI / 3, 0, 0]}>
                  <planeGeometry args={[7.0, 2.8]} />
                  <meshBasicMaterial
                    color="#475569"
                    transparent
                    opacity={Math.min(0.38, 0.14 + 0.22 * hazeStrength)}
                    depthWrite={false}
                  />
                </mesh>
              ))}
            </group>
          </>
        )}

        {/* Tsunami & Flood dynamic rippling water surge across Floor 4 */}
        {scenarioId === 'flood' && (
          <InteriorWaterRipple hazardLevel={hazardLevel} calm={calm} silenceActive={isSilence} />
        )}
      </group>

      {!calm && cameraPerspective === '3rd' && (
        <OrbitControls
          enablePan={false}
          enableZoom
          minDistance={5}
          maxDistance={13}
          maxPolarAngle={Math.PI / 2.25}
          minPolarAngle={0.35}
        />
      )}
    </>
  )
}

class InteriorErrorBoundary extends Component<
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

export function Floor4Interior3D(props: Floor4Interior3DProps) {
  const { calm } = useCalm()
  const fallback = (
    <div className="h-full w-full flex items-center justify-center text-xs text-[#475569] bg-[#F6F1E7]">
      Floor 4 Architectural 3D View
    </div>
  )

  return (
    <InteriorErrorBoundary fallback={fallback}>
      <div
        className="h-full w-full rounded-lg overflow-hidden"
        data-testid="floor4-3d"
        data-frameloop={calm ? 'demand' : 'always'}
      >
        <Canvas
          shadows
          dpr={[1, 1.5]}
          frameloop={calm ? 'demand' : 'always'}
          camera={{ fov: 40, near: 0.2, far: 80, position: CAMERA_TARGETS.overview.pos }}
          gl={{ antialias: true, powerPreference: 'default' }}
        >
          <color attach="background" args={['#EAE3D4']} />
          <fog attach="fog" args={['#EAE3D4', 15, 36]} />
          <Suspense fallback={null}>
            <InteriorSceneWorld {...props} calm={calm} />
          </Suspense>
        </Canvas>
      </div>
    </InteriorErrorBoundary>
  )
}
