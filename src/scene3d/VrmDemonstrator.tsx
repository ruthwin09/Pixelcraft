import { Component, Suspense, useEffect, useRef, useState, type ReactNode } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { VRM, VRMExpressionPresetName, VRMHumanBoneName, VRMLoaderPlugin, VRMUtils } from '@pixiv/three-vrm'
import { useCalm } from '../a11y/useCalm'
import type { DemoPose } from '../engine/introBriefing'

const VRM_MODEL_URL = '/models/human/victoria-jeans.vrm'

function applyPose(vrm: VRM, pose: DemoPose | 'office-idle', t: number, calm: boolean) {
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

  if (pose === 'silence') {
    // Attentive upright stance, subtle scanning head movement looking for exits
    setRot(VRMHumanBoneName.Spine, breath, 0, 0)
    setRot(VRMHumanBoneName.Chest, breath * 0.6, 0, 0)
    setRot(VRMHumanBoneName.Head, 0.03, calm ? 0.15 : Math.sin(t * 0.85) * 0.32, 0)
    setRot(VRMHumanBoneName.LeftUpperArm, 0.08, 0, 1.18)
    setRot(VRMHumanBoneName.LeftLowerArm, 0, -0.25, 0.15)
    setRot(VRMHumanBoneName.RightUpperArm, 0.08, 0, -1.18)
    setRot(VRMHumanBoneName.RightLowerArm, 0, 0.25, -0.15)
  } else if (pose === 'authority') {
    // Listening / questioning gesture: right hand raised gently near chest, slight head tilt
    setRot(VRMHumanBoneName.Spine, 0.02 + breath, -0.05, 0)
    setRot(VRMHumanBoneName.Head, 0.05, calm ? -0.12 : Math.sin(t * 1.1) * 0.18, -0.06)
    setRot(VRMHumanBoneName.LeftUpperArm, 0.1, 0, 1.12)
    setRot(VRMHumanBoneName.LeftLowerArm, 0, -0.35, 0.2)
    setRot(VRMHumanBoneName.RightUpperArm, -0.25 + sway * 0.05, 0.35, -0.78)
    setRot(VRMHumanBoneName.RightLowerArm, -0.4, 0.85, -0.35)
  } else if (pose === 'neutral') {
    // Composed neutral presentation stance
    setRot(VRMHumanBoneName.Spine, breath, 0, 0)
    setRot(VRMHumanBoneName.Head, 0.02, calm ? 0 : sway * 0.08, 0)
    setRot(VRMHumanBoneName.LeftUpperArm, 0.12, 0.1, 1.05)
    setRot(VRMHumanBoneName.LeftLowerArm, -0.2, -0.55, 0.25)
    setRot(VRMHumanBoneName.RightUpperArm, 0.12, -0.1, -1.05)
    setRot(VRMHumanBoneName.RightLowerArm, -0.2, 0.55, -0.25)
  } else if (pose === 'report') {
    // Open guiding gesture pointing forward/side toward safe route
    setRot(VRMHumanBoneName.Spine, 0.02 + breath, 0.08, 0)
    setRot(VRMHumanBoneName.Head, 0, calm ? 0.08 : sway * 0.12, 0.03)
    setRot(VRMHumanBoneName.LeftUpperArm, -0.18, -0.2, 0.72 + sway * 0.04)
    setRot(VRMHumanBoneName.LeftLowerArm, -0.25, -0.4, 0.2)
    setRot(VRMHumanBoneName.RightUpperArm, 0.08, 0, -1.16)
    setRot(VRMHumanBoneName.RightLowerArm, 0, 0.25, -0.15)
  } else {
    // office-idle (used inside Floor 4)
    setRot(VRMHumanBoneName.Spine, breath, 0, 0)
    setRot(VRMHumanBoneName.Head, 0.04, calm ? 0 : Math.sin(t * 0.7) * 0.2, 0)
    setRot(VRMHumanBoneName.LeftUpperArm, 0.06, 0, 1.2)
    setRot(VRMHumanBoneName.RightUpperArm, 0.06, 0, -1.2)
  }

  // Periodic natural eye blink
  if (vrm.expressionManager) {
    const blinkCycle = calm ? 1 : Math.abs(Math.sin(t * 0.65))
    const blinkVal = blinkCycle < 0.06 ? 1 : 0
    vrm.expressionManager.setValue(VRMExpressionPresetName.Blink, blinkVal)
    vrm.expressionManager.setValue(
      VRMExpressionPresetName.Neutral,
      pose === 'neutral' ? 0.6 : 0.25,
    )
  }
}

export function VrmHumanoidMesh({
  pose,
  calm,
  frozen = false,
  position = [0, 0, 0],
  rotationY = 0,
  scale = 1,
}: {
  pose: DemoPose | 'office-idle'
  calm: boolean
  frozen?: boolean
  position?: [number, number, number]
  rotationY?: number
  scale?: number
}) {
  const [vrm, setVrm] = useState<VRM | null>(null)
  const timeRef = useRef(0)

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
            obj.castShadow = true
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
  }, [])

  useEffect(() => {
    if (!vrm) return
    applyPose(vrm, pose, timeRef.current, calm || frozen)
    vrm.update(0)
  }, [vrm, pose, calm, frozen])

  useFrame((_, delta) => {
    if (!vrm || calm || frozen) return
    timeRef.current += delta
    applyPose(vrm, pose, timeRef.current, false)
    vrm.update(delta)
  })

  if (!vrm) return null

  return (
    <primitive
      object={vrm.scene}
      position={position}
      rotation={[0, rotationY, 0]}
      scale={scale}
    />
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
