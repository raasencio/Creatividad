import { Suspense, useEffect, useRef } from 'react'
import type { RefObject } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer, PerformanceMonitor, PerspectiveCamera } from '@react-three/drei'
import { MathUtils, PCFShadowMap } from 'three'
import type { PerspectiveCamera as ThreePerspectiveCamera } from 'three'
import { Pastry } from './Pastry'

export type SceneInput = {
  yaw: number
  pitch: number
  hoverX: number
  hoverY: number
  invalidate?: () => void
}

type CanvasProps = {
  input: RefObject<SceneInput>
  detail: boolean
  motion: boolean
  visible: boolean
  onReady: () => void
  onInvalidate: (invalidate: () => void) => void
  onUnavailable: () => void
  onReduceQuality: () => void
}

function CameraRig({ input, motion }: Pick<CanvasProps, 'input' | 'motion'>) {
  const size = useThree((state) => state.size)
  const camera = useRef<ThreePerspectiveCamera>(null!)
  const rig = useRef({ x: 0.18, y: 1.56, z: 9.1 })
  const aspect = size.width / Math.max(size.height, 1)
  const span = Math.max(5.95, 6.4 / aspect)
  const fov = MathUtils.radToDeg(2 * Math.atan(span / 18.7))

  useFrame((_, delta) => {
    const { yaw, pitch, hoverX, hoverY } = input.current
    const x = yaw + (motion ? hoverX * 0.36 : 0)
    const height = pitch + (motion ? hoverY * 0.19 : 0)
    const targetX = Math.sin(x) * 8.9 + 0.18
    const targetZ = Math.cos(x) * 9.1
    const rate = motion ? 1 - Math.exp(-Math.min(delta, 0.05) * 5.3) : 1
    rig.current.x = MathUtils.lerp(rig.current.x, targetX, rate)
    rig.current.y = MathUtils.lerp(rig.current.y, 1.56 + height, rate)
    rig.current.z = MathUtils.lerp(rig.current.z, targetZ, rate)
    camera.current.position.set(rig.current.x, rig.current.y, rig.current.z)
    camera.current.lookAt(0, -0.24, 0)
  })
  return <PerspectiveCamera ref={camera} makeDefault fov={fov} near={0.15} far={45} />
}

function SceneStatus({ onReady, onUnavailable }: Pick<CanvasProps, 'onReady' | 'onUnavailable'>) {
  const gl = useThree((state) => state.gl)
  const invalidate = useThree((state) => state.invalidate)
  const ready = useRef(false)
  const notify = useRef<number | undefined>(undefined)

  useFrame(() => {
    if (ready.current) return
    ready.current = true
    notify.current = requestAnimationFrame(onReady)
  })

  useEffect(() => {
    const canvas = gl.domElement
    const contextLost = (event: Event) => {
      event.preventDefault()
      onUnavailable()
    }
    canvas.addEventListener('webglcontextlost', contextLost)
    invalidate()
    return () => {
      canvas.removeEventListener('webglcontextlost', contextLost)
      if (notify.current !== undefined) cancelAnimationFrame(notify.current)
      ready.current = false
    }
  }, [gl, invalidate, onUnavailable])
  return null
}

export default function CakeCanvas({ input, detail, motion, visible, onReady, onInvalidate, onUnavailable, onReduceQuality }: CanvasProps) {
  return (
    <Canvas
      aria-hidden="true"
      shadows={detail ? { type: PCFShadowMap } : false}
      dpr={detail ? [1, 1.5] : [1, 1.15]}
      frameloop={motion && visible ? 'always' : 'demand'}
      gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
      onCreated={({ gl, invalidate }) => {
        gl.setClearColor(0x000000, 0)
        gl.toneMappingExposure = 1.18
        onInvalidate(invalidate)
      }}
    >
      <CameraRig input={input} motion={motion} />
      <ambientLight intensity={0.25} color="#fce1d2" />
      <hemisphereLight args={['#f4ddc9', '#835040', 0.71]} />
      <directionalLight color="#fff0de" intensity={2.8} position={[-3, 4.7, 5.2]} castShadow={detail}
        shadow-mapSize={[1024, 1024]} shadow-camera-left={-4} shadow-camera-right={4}
        shadow-camera-top={4} shadow-camera-bottom={-4} shadow-normalBias={0.039} shadow-bias={-0.0008}
        shadow-radius={2.6} />
      <directionalLight color="#ffb477" intensity={1.65} position={[4.5, 2.0, -4.4]} />
      <directionalLight color="#bbcbf3" intensity={0.62} position={[-5, 0.7, -1.0]} />
      <pointLight color="#ffd3a5" intensity={8} decay={2} position={[2.1, -1.35, 3.2]} />
      <Environment resolution={detail ? 128 : 64} frames={1}>
        <Lightformer form="rect" color="#fff0e0" intensity={2.9} scale={[5.2, 3.2, 1]} position={[-2, 4, 3]} target={[0, 0, 0]} />
        <Lightformer form="rect" color="#ffa755" intensity={3.7} scale={[2, 4, 1]} position={[4, 1, -2]} target={[0, 0, 0]} />
        <Lightformer form="rect" color="#bbb8ef" intensity={0.9} scale={[1.5, 3, 1]} position={[-4, -0.4, -2]} target={[0, 0, 0]} />
      </Environment>
      <Suspense fallback={null}>
        <Pastry detail={detail} motion={motion} />
        <SceneStatus onReady={onReady} onUnavailable={onUnavailable} />
      </Suspense>
      {detail && motion && visible && <PerformanceMonitor flipflops={1} onDecline={onReduceQuality} onFallback={onReduceQuality} />}
    </Canvas>
  )
}
