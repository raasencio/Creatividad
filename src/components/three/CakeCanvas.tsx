import { Suspense, useEffect, useRef } from 'react'
import type { RefObject } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import { PCFShadowMap } from 'three'
import type { DirectionalLight } from 'three'
import { mix, transition } from '../../features/cinematic/timeline'
import type { FilmInput, IngredientId } from '../../features/cinematic/timeline'
import { CinematicCamera } from './CinematicCamera'
import { Pastry } from './Pastry'
import { FrameBudget } from './FrameBudget'
import { profiles } from './quality'
import type { Quality, RenderQuality } from './quality'

type CanvasProps = {
  input: RefObject<FilmInput>
  quality: RenderQuality
  allowHigh: boolean
  ready: boolean
  compact: boolean
  software: boolean
  motion: boolean
  visible: boolean
  onReady: () => void
  onInvalidate: (invalidate: () => void) => void
  onUnavailable: () => void
  onQuality: (quality: Quality) => void
  onInspect: (ingredient: IngredientId) => void
}

function StudioLighting({ input, quality }: Pick<CanvasProps, 'input' | 'quality'>) {
  const key = useRef<DirectionalLight>(null!)
  const rim = useRef<DirectionalLight>(null!)
  const previous = useRef(-1)
  const shadowSize = profiles[quality].shadows
  useEffect(() => {
    const shadow = key.current.shadow
    if (shadowSize) shadow.map?.setSize(shadowSize, shadowSize)
    else {
      shadow.dispose()
      shadow.map = null
    }
  }, [shadowSize])
  useFrame(() => {
    const progress = input.current.progress
    if (progress === previous.current) return
    previous.current = progress
    const inspection = transition(progress, 0.40, 0.51) * (1 - transition(progress, 0.72, 0.84))
    key.current.intensity = mix(2.8, 3.34, inspection)
    rim.current.intensity = mix(1.65, 2.2, transition(progress, 0.77, 1))
  })
  return (
    <>
      <ambientLight intensity={0.25} color="#fce1d2" />
      <hemisphereLight args={['#f4ddc9', '#835040', 0.71]} />
      <directionalLight ref={key} color="#fff0de" intensity={2.8} position={[-3, 4.7, 5.2]} castShadow={shadowSize > 0}
        shadow-mapSize={[shadowSize || 512, shadowSize || 512]} shadow-camera-left={-4} shadow-camera-right={4}
        shadow-camera-top={4} shadow-camera-bottom={-4} shadow-normalBias={0.039} shadow-bias={-0.0008}
        shadow-radius={2.6} />
      <directionalLight ref={rim} color="#ffb477" intensity={1.65} position={[4.5, 2.0, -4.4]} />
      <directionalLight color="#bbcbf3" intensity={0.62} position={[-5, 0.7, -1.0]} />
      <pointLight color="#ffd3a5" intensity={8} decay={2} position={[2.1, -1.35, 3.2]} />
    </>
  )
}

function ShadowBudget({ input, quality, motion }: Pick<CanvasProps, 'input' | 'quality' | 'motion'>) {
  const previous = useRef({ progress: -1, focus: null as IngredientId | null, time: -Infinity, motion })
  useFrame(({ gl, clock }) => {
    if (!profiles[quality].shadows) return
    const last = previous.current
    const { progress, focus } = input.current
    const time = clock.elapsedTime
    const poseChanged = Math.abs(last.progress - progress) > 0.002 || last.focus !== focus || last.motion !== motion
    if (last.progress < 0 || poseChanged || (motion && time - last.time > 0.16)) {
      gl.shadowMap.needsUpdate = true
      last.progress = progress
      last.focus = focus
      last.motion = motion
      last.time = time
    }
  })
  useEffect(() => { previous.current.progress = -1 }, [quality])
  return null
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

export default function CakeCanvas({ input, quality, compact, software, motion, visible, ready, allowHigh, onReady, onInvalidate, onUnavailable, onQuality, onInspect }: CanvasProps) {
  const profile = profiles[quality]
  return (
    <Canvas
      aria-hidden="true"
      shadows={profile.shadows ? { type: PCFShadowMap, autoUpdate: false } : false}
      dpr={software ? 0.67 : profile.dpr}
      frameloop={visible ? 'demand' : 'never'}
      gl={{ alpha: true, antialias: !software, powerPreference: 'high-performance' }}
      onCreated={({ gl, invalidate }) => {
        gl.setClearColor(0x000000, 0)
        gl.toneMappingExposure = 1.18
        onInvalidate(invalidate)
      }}
    >
      <CinematicCamera input={input} motion={motion} compact={compact} />
      <StudioLighting input={input} quality={quality} />
      <ShadowBudget input={input} quality={quality} motion={motion} />
      <Environment resolution={quality === 'high' ? 128 : 64} frames={1}>
        <Lightformer form="rect" color="#fff0e0" intensity={2.9} scale={[5.2, 3.2, 1]} position={[-2, 4, 3]} target={[0, 0, 0]} />
        <Lightformer form="rect" color="#ffa755" intensity={3.7} scale={[2, 4, 1]} position={[4, 1, -2]} target={[0, 0, 0]} />
        <Lightformer form="rect" color="#bbb8ef" intensity={0.9} scale={[1.5, 3, 1]} position={[-4, -0.4, -2]} target={[0, 0, 0]} />
      </Environment>
      <Suspense fallback={null}>
        <Pastry quality={quality} motion={motion} compact={compact} input={input} onInspect={onInspect} />
        <SceneStatus onReady={onReady} onUnavailable={onUnavailable} />
      </Suspense>
      <FrameBudget active={motion && visible && ready} ready={ready} quality={quality} allowHigh={allowHigh} onQuality={onQuality} />
    </Canvas>
  )
}
