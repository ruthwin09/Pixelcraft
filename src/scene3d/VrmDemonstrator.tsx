import { Component, Suspense, useEffect, useRef, useState, type ReactNode } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { VRM, VRMExpressionPresetName, VRMHumanBoneName, VRMLoaderPlugin, VRMUtils } from '@pixiv/three-vrm'
import { useCalm } from '../a11y/useCalm'
import type { DemoPose } from '../engine/introBriefing'
import { useSimStore } from '../engine/store'

export type VrmPose =
  | DemoPose
  | 'office-idle'
  | 'live-listen'
  | 'live-approve'
  | 'live-caution'
  | 'live-panic'

const VRM_MODEL_URL = '/models/human/victoria-jeans.vrm'

function applyPose(vrm: VRM, pose: VrmPose, t: number, calm: boolean, speaking = false) {
  const h = vrm.humanoid
  if (!h) return

  const setRot = (bone: VRMHumanBoneName, x: number, y: number, z: number) => {
    const node = h.getNormalizedBoneNode(bone)
    if (node) {
      node.rotation.set(x, y, z)
    }
  }

  const sway = calm ? 0 : Math.sin(t * 1.4)
  const breath = calm ? 0 : Math.sin(t * 2.1) * 0.02

  // Node-verified world coordinates for victoria-jeans.vrm (VRM0 + rotateVRM0):
  // LeftUpperArm:  +z lowers arm down, -y swings forward (+Z), +x turns palm up
  // LeftLowerArm:  -y bends elbow forward toward chest (+Z)
  // RightUpperArm: -z lowers arm down, +y swings forward (+Z), +x turns palm up
  // RightLowerArm: +y bends elbow forward toward chest (+Z)
  if (pose === 'silence' || pose === 'live-listen') {
    setRot(VRMHumanBoneName.Spine, breath + 0.02, 0, 0)
    setRot(VRMHumanBoneName.Chest, breath * 0.6, 0, 0)
    setRot(VRMHumanBoneName.Head, 0.03, calm ? 0.1 : Math.sin(t * 0.9) * 0.22, 0)
    setRot(VRMHumanBoneName.LeftUpperArm, 0.04, 0.08, 1.28)
    setRot(VRMHumanBoneName.LeftLowerArm, 0, -0.22, 0)
    setRot(VRMHumanBoneName.LeftHand, 0, 0, -0.06)
    setRot(VRMHumanBoneName.RightUpperArm, 0.04, -0.08, -1.28)
    setRot(VRMHumanBoneName.RightLowerArm, 0, 0.22, 0)
    setRot(VRMHumanBoneName.RightHand, 0, 0, 0.06)
  } else if (pose === 'live-approve' || pose === 'report') {
    const nod = calm ? 0.04 : Math.sin(t * 2.4) * 0.06
    setRot(VRMHumanBoneName.Spine, 0.02 + breath, -0.06, 0)
    setRot(VRMHumanBoneName.Chest, breath * 0.5, 0, 0)
    setRot(VRMHumanBoneName.Head, nod, 0.06 + sway * 0.08, 0.03)
    setRot(VRMHumanBoneName.LeftUpperArm, 0.22, -0.35 + sway * 0.04, 1.05)
    setRot(VRMHumanBoneName.LeftLowerArm, 0, -1.15 + sway * 0.05, 0)
    setRot(VRMHumanBoneName.LeftHand, -0.12, 0.08, -0.08)
    setRot(VRMHumanBoneName.RightUpperArm, 0.04, -0.1, -1.26)
    setRot(VRMHumanBoneName.RightLowerArm, 0, 0.3, 0)
    setRot(VRMHumanBoneName.RightHand, 0, 0, 0.06)
  } else if (pose === 'live-caution' || pose === 'authority') {
    setRot(VRMHumanBoneName.Spine, 0.03 + breath, -0.05, 0)
    setRot(VRMHumanBoneName.Chest, breath * 0.5, 0, 0)
    setRot(VRMHumanBoneName.Head, 0.04, calm ? -0.1 : Math.sin(t * 1.15) * 0.16, -0.05)
    setRot(VRMHumanBoneName.LeftUpperArm, 0.05, -0.12, 1.24)
    setRot(VRMHumanBoneName.LeftLowerArm, 0, -0.4, 0)
    setRot(VRMHumanBoneName.LeftHand, 0, 0, -0.06)
    setRot(VRMHumanBoneName.RightUpperArm, 0.28, 0.42 + sway * 0.04, -1.06)
    setRot(VRMHumanBoneName.RightLowerArm, 0, 1.48 + sway * 0.05, 0)
    setRot(VRMHumanBoneName.RightHand, -0.1, -0.08, 0.08)
  } else if (pose === 'live-panic') {
    const urgent = calm ? 0 : Math.sin(t * 3.6) * 0.08
    setRot(VRMHumanBoneName.Spine, 0.05 + breath * 1.4, calm ? 0 : Math.sin(t * 2.0) * 0.05, 0)
    setRot(VRMHumanBoneName.Chest, 0.03, 0, 0)
    setRot(VRMHumanBoneName.Head, -0.03, calm ? -0.12 : Math.sin(t * 2.6) * 0.18, -0.04)
    setRot(VRMHumanBoneName.LeftUpperArm, 0.25, -0.45 + urgent * 0.4, 0.98)
    setRot(VRMHumanBoneName.LeftLowerArm, 0, -1.45 - urgent * 0.4, 0)
    setRot(VRMHumanBoneName.LeftHand, -0.1, 0.12, -0.08)
    setRot(VRMHumanBoneName.RightUpperArm, 0.25, 0.45 - urgent * 0.4, -0.98)
    setRot(VRMHumanBoneName.RightLowerArm, 0, 1.45 + urgent * 0.4, 0)
    setRot(VRMHumanBoneName.RightHand, -0.1, -0.12, 0.08)
  } else if (pose === 'neutral') {
    setRot(VRMHumanBoneName.Spine, breath, 0, 0)
    setRot(VRMHumanBoneName.Head, 0.02, calm ? 0 : sway * 0.08, 0)
    setRot(VRMHumanBoneName.LeftUpperArm, 0.15, -0.24, 1.16)
    setRot(VRMHumanBoneName.LeftLowerArm, 0, -0.82, 0)
    setRot(VRMHumanBoneName.LeftHand, 0, 0, -0.08)
    setRot(VRMHumanBoneName.RightUpperArm, 0.15, 0.24, -1.16)
    setRot(VRMHumanBoneName.RightLowerArm, 0, 0.82, 0)
    setRot(VRMHumanBoneName.RightHand, 0, 0, 0.08)
  } else {
    // office-idle
    setRot(VRMHumanBoneName.Spine, breath, 0, 0)
    setRot(VRMHumanBoneName.Head, 0.04, calm ? 0 : Math.sin(t * 0.7) * 0.18, 0)
    setRot(VRMHumanBoneName.LeftUpperArm, 0.04, 0.08, 1.26)
    setRot(VRMHumanBoneName.LeftLowerArm, 0, -0.22, 0)
    setRot(VRMHumanBoneName.RightUpperArm, 0.04, -0.08, -1.26)
    setRot(VRMHumanBoneName.RightLowerArm, 0, 0.22, 0)
  }

  // Facial expressions + subtle blink + responsive mouth motion while speaking
  if (vrm.expressionManager) {
    const blinkCycle = calm ? 1 : Math.abs(Math.sin(t * 0.65))
    const blinkVal = blinkCycle < 0.06 ? 1 : 0
    vrm.expressionManager.setValue(VRMExpressionPresetName.Blink, blinkVal)
    vrm.expressionManager.setValue(VRMExpressionPresetName.Happy, pose === 'live-approve' ? 0.55 : 0)
    vrm.expressionManager.setValue(VRMExpressionPresetName.Sad, pose === 'live-panic' ? 0.45 : 0)
    vrm.expressionManager.setValue(VRMExpressionPresetName.Surprised, pose === 'live-panic' ? 0.38 : 0)
    vrm.expressionManager.setValue(
      VRMExpressionPresetName.Neutral,
      pose === 'neutral' ? 0.6 : pose === 'live-panic' || pose === 'live-approve' ? 0.1 : 0.28,
    )
    const mouthVal = speaking && !calm ? Math.max(0, Math.sin(t * 11.5) * 0.45 + 0.15) : 0
    vrm.expressionManager.setValue(VRMExpressionPresetName.Aa, mouthVal)
  }
}

function resolveLivePoseFromStore(): { pose: VrmPose; speaking: boolean } {
  const s = useSimStore.getState()
  if (s.phase === 'silence') {
    return { pose: 'live-listen', speaking: false }
  }
  const outcome = s.lastOutcome
  const recentFeedback = outcome ? s.elapsedMs - outcome.atMs < 7500 : false
  if (outcome?.severity === 'critical' || s.floorPanicLevel >= 0.52) {
    return { pose: 'live-panic', speaking: recentFeedback }
  }
  if (outcome?.severity === 'caution') {
    return { pose: 'live-caution', speaking: recentFeedback }
  }
  if (outcome?.severity === 'good') {
    return { pose: 'live-approve', speaking: recentFeedback }
  }
  return { pose: s.activeDecision ? 'live-caution' : 'live-listen', speaking: Boolean(s.activeDecision) }
}

export function VrmHumanoidMesh({
  pose,
  calm,
  frozen = false,
  liveStoreSync = false,
  position = [0, 0, 0],
  rotationY = 0,
  scale = 1,
}: {
  pose: VrmPose
  calm: boolean
  frozen?: boolean
  liveStoreSync?: boolean
  position?: [number, number, number]
  rotationY?: number
  scale?: number
}) {
  const [vrm, setVrm] = useState<VRM | null>(null)
  const timeRef = useRef(0)
  const accumRef = useRef(0)

  useEffect(() => {
    let active = true
    let loadedVrm: VRM | null = null
    const loader = new GLTFLoader()
    loader.register((parser) => new VRMLoaderPlugin(parser))

    const timer = setTimeout(() => {
      loader.load(
        VRM_MODEL_URL,
        (gltf) => {
          if (!active) {
            VRMUtils.deepDispose(gltf.scene)
            return
          }
          const loaded = gltf.userData.vrm as VRM | undefined
          if (!loaded) return
          VRMUtils.rotateVRM0(loaded)
          loaded.scene.traverse((obj) => {
            obj.frustumCulled = false
            obj.castShadow = !liveStoreSync
          })
          applyPose(loaded, pose, 0, true)
          loaded.update(0)
          loadedVrm = loaded
          setVrm(loaded)
        },
        undefined,
        () => {
          // Fallback silently if VRM asset unavailable in headless unit tests
        },
      )
    }, 60)

    return () => {
      active = false
      clearTimeout(timer)
      if (loadedVrm) {
        VRMUtils.deepDispose(loadedVrm.scene)
      }
    }
  }, [liveStoreSync])

  useEffect(() => {
    if (!vrm) return
    const resolved = liveStoreSync ? resolveLivePoseFromStore() : { pose, speaking: false }
    applyPose(vrm, resolved.pose, timeRef.current, calm || frozen, resolved.speaking)
    vrm.update(0)
  }, [vrm, pose, calm, frozen, liveStoreSync])

  useFrame((_, delta) => {
    if (!vrm || calm || frozen) return
    if (liveStoreSync) {
      accumRef.current += delta
      if (accumRef.current < 0.032) return
      const step = accumRef.current
      accumRef.current = 0
      timeRef.current += step
      const resolved = resolveLivePoseFromStore()
      applyPose(vrm, resolved.pose, timeRef.current, false, resolved.speaking)
      vrm.update(step)
      return
    }
    timeRef.current += delta
    applyPose(vrm, pose, timeRef.current, false, false)
    vrm.update(delta)
  })

  if (!vrm) return null

  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      <primitive object={vrm.scene} />
    </group>
  )
}

class VrmErrorBoundary extends Component<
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

function VrmStageCamera() {
  const { camera } = useThree()
  useEffect(() => {
    camera.position.set(0.1, 1.02, 3.25)
    camera.lookAt(0, 0.88, 0)
  }, [camera])
  return null
}

export function VrmBriefingStage({ pose }: { pose: DemoPose }) {
  const { calm } = useCalm()
  const fallback = (
    <div className="h-full w-full flex items-center justify-center text-xs text-[#475569] bg-[#E8EEF5]/60 rounded-xl">
      3D Demonstrator Ready
    </div>
  )

  return (
    <VrmErrorBoundary fallback={fallback}>
      <div
        className="h-full w-full relative"
        data-testid="vrm-briefing-stage"
        data-frameloop={calm ? 'demand' : 'always'}
      >
        <Canvas
          shadows
          dpr={[1, 1.5]}
          frameloop={calm ? 'demand' : 'always'}
          camera={{ fov: 36, near: 0.1, far: 30, position: [0.1, 1.02, 3.25] }}
          gl={{ antialias: true, alpha: true }}
        >
          <VrmStageCamera />
          <Environment resolution={128}>
            <Lightformer form="rect" intensity={1.3} position={[2, 4, 3]} scale={[6, 6, 1]} color="#FFF9EF" />
            <Lightformer form="rect" intensity={0.7} position={[-3, 2, 2]} scale={[5, 5, 1]} color="#DCE9F7" />
          </Environment>
          <hemisphereLight args={['#F8FAFC', '#94A3B8', 0.9]} />
          <directionalLight position={[2.2, 3.8, 3.2]} intensity={1.4} color="#FFF8EC" castShadow />

          {/* Studio plinth */}
          <mesh position={[0, -0.02, 0]} receiveShadow>
            <cylinderGeometry args={[0.72, 0.78, 0.04, 32]} />
            <meshStandardMaterial color="#E2E8F0" roughness={0.45} metalness={0.2} />
          </mesh>

          <Suspense fallback={null}>
            <VrmHumanoidMesh pose={pose} calm={calm} position={[0, 0, 0]} />
          </Suspense>
        </Canvas>
      </div>
    </VrmErrorBoundary>
  )
}
